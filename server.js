const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 4173;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/botleague";
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }
  },
  { timestamps: true }
);

const contactSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    enroll: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
const Contact = mongoose.model("Contact", contactSchema);

function createToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function publicUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });

    res.status(201).json({
      message: "Account created successfully.",
      token: createToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    res.status(500).json({ message: "Could not create account." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    res.json({
      message: "Logged in successfully.",
      token: createToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    res.status(500).json({ message: "Could not log in." });
  }
});

app.post("/api/contact", async (req, res) => {
  try {
    const { role, name, location, enroll } = req.body;

    if (!role || !name || !location || !enroll) {
      return res.status(400).json({ message: "Role, name, location, and enroll are required." });
    }

    const contact = await Contact.create({ role, name, location, enroll });

    const payload = {
      message: "Submission saved successfully.",
      contact: {
        id: contact._id.toString(),
        role: contact.role,
        name: contact.name,
        location: contact.location,
        enroll: contact.enroll
      }
    };

    if (req.is("application/x-www-form-urlencoded")) {
      return res.redirect("/?contact=saved#community");
    }

    res.status(201).json(payload);
  } catch (error) {
    res.status(500).json({ message: "Could not save submission." });
  }
});

app.get("/api/contact", async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 }).limit(50);
    res.json({
      count: contacts.length,
      contacts: contacts.map((contact) => ({
        id: contact._id.toString(),
        role: contact.role,
        name: contact.name,
        location: contact.location,
        enroll: contact.enroll,
        createdAt: contact.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({ message: "Could not load submissions." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`BotLeague app running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
