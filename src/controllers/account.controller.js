const Account = require("../models/account.model");

async function createAccountController(req, res) {
  const user = req.user;

  try {
    const account = await Account.create({
      user: user._id,
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      account,
    });
  } catch (error) {
    console.error("Account creation error", error.message);
    res.status(500).json({
      success: false,
      message: "Account creation error",
      error: error.message,
    });
  }
}

async function getUserAccountController(req, res) {
  const accounts = await Account.find({ user: req.user._id });
  if (!accounts) {
    return res.status(400).json({
      message: "No account found, Please create one.",
    });
  }

  res.status(200).json({
    message: "Accounts fetched successfully",
    accounts,
  });
}

async function getUserBalanceController(req, res) {
  const {accountId} = req.params
  const account = await Account.findOne({
    _id : accountId,
    user : req.user._id
  })

  if(!account){
    res.status(400).json({
      message: "Account not found"
    });
  }
  const balance = await account.getBalance();

  res.status(200).json({
    message: "Account balance fetched successfully",
    accountId,
    balance,
  });
}

module.exports = {
  createAccountController,
  getUserAccountController,
  getUserBalanceController,
};
