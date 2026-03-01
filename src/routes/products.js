const express = require("express");
const router = express.Router();
const db = require("../db");

/*
GET /api/products/:id
*/
router.get("/:id", async (req, res) => {
  const id = req.params.id;

  try {
    const result = await db.query(
      "SELECT id,name,stock,version FROM products WHERE id=$1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Product not found",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Server error",
    });
  }
});

/*
POST /api/products/reset
*/
router.post("/reset", async (req, res) => {
  try {
    await db.query("UPDATE products SET stock=100, version=1 WHERE id=1");
    await db.query("UPDATE products SET stock=50, version=1 WHERE id=2");

    res.json({
      message: "Product inventory reset successfully.",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Reset failed",
    });
  }
});

module.exports = router;