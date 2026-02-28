const Transaction = require("../models/transaction.model");
const Ledger = require("../models/ledger.model");
const Account = require("../models/account.model");
const emailService = require("../services/email.service");
const mongoose = require("mongoose");

async function createTransaction(req, res) {
  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "fromAccount, toAccount, amount, idempotencyKey are required",
    });
  }

  const session = await mongoose.startSession();

  try {
    let transaction;
    let toUserAccount;

    await session.withTransaction(async () => {
      /**
       * 1. Check accounts inside session
       */
      const fromUserAccount =
        await Account.findById(fromAccount).session(session);
      toUserAccount = await Account.findById(toAccount)
        .populate("user")
        .session(session);

      if (!fromUserAccount || !toUserAccount) {
        throw new Error("Invalid fromAccount or toAccount");
      }

      /**
       * 2. Idempotency check
       */
      const existing = await Transaction.findOne({ idempotencyKey }).session(
        session,
      );

      if (existing) {
        if (existing.status === "COMPLETED") {
          transaction = existing;
          return;
        }
        if (existing.status === "PENDING") {
          throw new Error("Transaction already processing");
        }
        if (existing.status === "FAILED" || existing.status === "REVERSED") {
          throw new Error("Transaction previously failed/reversed");
        }
      }

      /**
       * 3. Account status check
       */
      if (
        fromUserAccount.status !== "ACTIVE" ||
        toUserAccount.status !== "ACTIVE"
      ) {
        throw new Error("Both accounts must be ACTIVE");
      }

      /**
       * 4. Balance check INSIDE session
       */
      const balance = await fromUserAccount.getBalance({ session });

      if (balance < amount) {
        throw new Error(`Insufficient balance. Current balance is ${balance}`);
      }

      /**
       * 5. Create PENDING transaction
       */
      [transaction] = await Transaction.create(
        [
          {
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING",
          },
        ],
        { session },
      );

      /**
       * 6 & 7. Create ledger entries
       */
      await Ledger.create(
        [
          {
            account: fromAccount,
            amount,
            transaction: transaction._id,
            type: "DEBIT",
          },
          {
            account: toAccount,
            amount,
            transaction: transaction._id,
            type: "CREDIT",
          },
        ],
        { session, ordered: true },
      );

      /**
       * 8. Mark completed
       */
      await Transaction.updateOne(
        { _id: transaction._id },
        { status: "COMPLETED" },
        { session },
      );
    });

    session.endSession();

    /**
     * 9. Send email AFTER commit
     */
    emailService
      .sendTransactionEmail(
        req.user.email,
        req.user.name,
        amount,
        toUserAccount.user.name,
      )
      .catch((err) => console.error("Email failed:", err.message));

    return res.status(201).json({
      message: "Transaction completed successfully",
      transaction,
    });
  } catch (error) {
    session.endSession();

    return res.status(400).json({
      message: error.message || "Transaction failed",
    });
  }
}

async function createInitialFundsTransaction(req, res) {
  const { toAccount, amount, idempotencyKey } = req.body;

  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "toAccount, amount and idempotency key are required",
    });
  }

  const session = await mongoose.startSession();

  try {
    let transaction;
    let toUserAccount;

    await session.withTransaction(async () => {
      toUserAccount = await Account.findById(toAccount)
        .populate("user")
        .session(session);
      if (!toUserAccount) {
        throw new Error("Invalid toAccount");
      }

      const fromUserAccount = await Account.findOne({
        user: req.user._id,
      }).session(session);
      if (!fromUserAccount) {
        throw new Error("System account not found");
      }

      /**
       * Create PENDING transaction
       */
      [transaction] = await Transaction.create(
        [
          {
            fromAccount: fromUserAccount._id,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING",
          },
        ],
        { session },
      );

      /**
       * Ledger entries
       */
      await Ledger.create(
        [
          {
            account: fromUserAccount._id,
            amount,
            transaction: transaction._id,
            type: "DEBIT",
          },
          {
            account: toAccount,
            amount,
            transaction: transaction._id,
            type: "CREDIT",
          },
        ],
        { session, ordered: true },
      );

      /**
       * Mark complete
       */
      await Transaction.updateOne(
        { _id: transaction._id },
        { status: "COMPLETED" },
        { session },
      );
    });

    session.endSession();

    emailService
      .sendFundsAddedEmail(
        toUserAccount.user.email,
        toUserAccount.user.name,
        amount,
      )
      .catch((err) => console.error("Email failed:", err.message));

    return res.status(201).json({
      message: "Initial funds transaction completed successfully",
      transaction,
    });
  } catch (error) {
    session.endSession();

    return res.status(400).json({
      message: error.message || "Initial funds transaction failed",
    });
  }
}

module.exports = { createTransaction, createInitialFundsTransaction };
