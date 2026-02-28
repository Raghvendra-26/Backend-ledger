const express = require("express");
const { authMiddleware } = require("../middlewares/auth.middleware");
const {
  createAccountController,
  getUserAccountController,
  getUserBalanceController,
} = require("../controllers/account.controller");

const router = express.Router();

/**
 * - POST /api/accounts
 * - Create a new account
 * - Protected route
 */
router.post("/", authMiddleware, createAccountController);

/**
 * - GET /api/accounts
 * - Get all accounts of the logged in user
 * - Protected route
 */
router.get("/", authMiddleware, getUserAccountController);

/**
 * - GET /api/accounts/balance/:accountId
 * - Get account balance
 * - Protected route
 */
router.get("/balance/:accountId", authMiddleware, getUserBalanceController);

module.exports = router;
