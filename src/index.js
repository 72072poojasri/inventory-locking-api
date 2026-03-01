require("dotenv").config();
const express = require("express");

const productsRoute = require("./routes/products");
const ordersRoute = require("./routes/orders");
const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

app.use("/api/products", productsRoute);
app.use("/api/orders", ordersRoute);
const PORT = process.env.API_PORT || 8080;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});