
import express from "express";
import bcrypt from "bcryptjs";
import { verifyTurnstile } from "../middleware/verifyTurnstile.js";

const router = express.Router();

const ALLOWED_ROLES = ["seeker", "employer"];

// Consistent API response
const sendError = (res, status, message) => {
  return res.status(status).json({
    success: false,
    message,
  });
};

// Safely format user data
const formatUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  companyName: user.companyName || null,
  initials: user.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .substring(0, 2)
    .toUpperCase(),
});

// REGISTER
router.post("/register", verifyTurnstile, async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = "seeker",
      companyName,
    } = req.body;

    // Validate required fields
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return sendError(res, 400, "Please provide valid registration details.");
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 80) {
      return sendError(res, 400, "Name must be between 2 and 80 characters.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return sendError(res, 400, "Please provide a valid email address.");
    }

    if (password.length < 8 || password.length > 72) {
      return sendError(
        res,
        400,
        "Password must be between 8 and 72 characters."
      );
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return sendError(res, 400, "Invalid account type.");
    }

    if (role === "employer" && (
      typeof companyName !== "string" ||
      companyName.trim().length < 2
    )) {
      return sendError(
        res,
        400,
        "Please provide a valid company name."
      );
    }

    // TODO: Replace with your database lookup
    // Example:
    // const existingUser = await User.findOne({ email: cleanEmail });

    // if (existingUser) {
    //   return sendError(res, 409, "An account with this email already exists.");
    // }

    // Hash password before saving
    const hashedPassword = await bcrypt.hash(password, 12);

    // TODO: Replace with actual database creation
    const user = {
      id: "temporary-user-id",
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role,
      companyName:
        role === "employer" ? companyName.trim() : null,
    };

    // TODO: Save user to database here

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: formatUser(user),
    });

  } catch (error) {
    console.error("Registration error:", error);

    return sendError(
      res,
      500,
      "Something went wrong while creating your account."
    );
  }
});

// LOGIN
router.post("/login", verifyTurnstile, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return sendError(res, 400, "Email and password are required.");
    }

    const cleanEmail = email.trim().toLowerCase();

    // TODO: Replace with actual database lookup
    // const user = await User.findOne({ email: cleanEmail });

    // Placeholder until database is connected
    const user = null;

    if (!user) {
      return sendError(res, 401, "Invalid email or password.");
    }

    // Compare submitted password with stored password hash
    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return sendError(res, 401, "Invalid email or password.");
    }

    // TODO: Create secure session or issue authentication token here

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      user: formatUser(user),
    });

  } catch (error) {
    console.error("Login error:", error);

    return sendError(
      res,
      500,
      "Something went wrong while logging in."
    );
  }
});

export default router;
