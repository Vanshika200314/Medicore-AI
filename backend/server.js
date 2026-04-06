const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// app.use("/api/patients", require("./routes/patientRoutes"));
// app.use("/api/ai", require("./routes/aiRoutes"));

app.get("/api/test", (req, res) => {
  res.json({ message: "API working perfectly" });
});

// Home route
app.get("/", (req, res) => {
  res.send("Medicore AI Backend Running");
}); 

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});