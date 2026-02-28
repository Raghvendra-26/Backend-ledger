const express = require("express");
const {
  userRegisterController,
  userLoginController,
  userLogoutController,
} = require("../controllers/auth.controller");

const router = express.Router();

// POST /api/auth/register
router.post("/register", userRegisterController);

// POST /api/auth/login
router.post("/login", userLoginController);

// POST /api/auth/login
router.post("/logout", userLogoutController);

module.exports = router;
