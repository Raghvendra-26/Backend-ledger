const { Router } = require("express");
const {
  authMiddleware,
  authSystemUserMiddleware,
} = require("../middlewares/auth.middleware");
const {
  createTransaction,
  createInitialFundsTransaction,
} = require("../controllers/transaction.controller");

const router = Router();

/**
 * - POST /api/transactions/
 * - Create a new transaction
 */

router.post("/", authMiddleware, createTransaction);

/**
 * - POST /api/transactions/system/initial-funds
 * - Create a new transaction
 */

router.post(
  "/system/initial-funds", authSystemUserMiddleware, createInitialFundsTransaction,
);

module.exports = router;
