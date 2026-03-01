const express = require("express");
const router = express.Router();
const db = require("../db");


/*
---------------------------------------------------
PESSIMISTIC LOCKING
POST /api/orders/pessimistic
---------------------------------------------------
*/
router.post("/pessimistic", async (req, res) => {

  const { productId, quantity, userId } = req.body;

  const client = await db.connect();

  try {

    await client.query("BEGIN");

    const productResult = await client.query(
      "SELECT * FROM products WHERE id=$1 FOR UPDATE",
      [productId]
    );

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Product not found" });
    }

    const product = productResult.rows[0];

    if (product.stock < quantity) {

      await client.query(
        "INSERT INTO orders(product_id,quantity_ordered,user_id,status) VALUES($1,$2,$3,$4)",
        [productId, quantity, userId, "FAILED_OUT_OF_STOCK"]
      );

      await client.query("COMMIT");

      return res.status(400).json({
        error: "Insufficient stock"
      });
    }

    const newStock = product.stock - quantity;

    await client.query(
      "UPDATE products SET stock=$1 WHERE id=$2",
      [newStock, productId]
    );

    const order = await client.query(
      "INSERT INTO orders(product_id,quantity_ordered,user_id,status) VALUES($1,$2,$3,$4) RETURNING id",
      [productId, quantity, userId, "SUCCESS"]
    );

    await client.query("COMMIT");

    res.status(201).json({
      orderId: order.rows[0].id,
      productId,
      quantityOrdered: quantity,
      stockRemaining: newStock
    });

  } catch (error) {

    await client.query("ROLLBACK");
    console.error(error);

    res.status(500).json({
      error: "Order failed"
    });

  } finally {
    client.release();
  }

});


/*
---------------------------------------------------
OPTIMISTIC LOCKING
POST /api/orders/optimistic
---------------------------------------------------
*/
router.post("/optimistic", async (req, res) => {

  const { productId, quantity, userId } = req.body;

  const maxRetries = process.env.MAX_RETRIES || 3;

  let attempt = 0;

  while (attempt < maxRetries) {

    try {

      const productResult = await db.query(
        "SELECT * FROM products WHERE id=$1",
        [productId]
      );

      if (productResult.rows.length === 0) {
        return res.status(404).json({ error: "Product not found" });
      }

      const product = productResult.rows[0];

      if (product.stock < quantity) {

        await db.query(
          "INSERT INTO orders(product_id,quantity_ordered,user_id,status) VALUES($1,$2,$3,$4)",
          [productId, quantity, userId, "FAILED_OUT_OF_STOCK"]
        );

        return res.status(400).json({
          error: "Insufficient stock"
        });
      }

      const newStock = product.stock - quantity;
      const newVersion = product.version + 1;

      const updateResult = await db.query(
        `UPDATE products 
         SET stock=$1, version=$2
         WHERE id=$3 AND version=$4`,
        [newStock, newVersion, productId, product.version]
      );

      if (updateResult.rowCount === 0) {

        attempt++;

        const delay = 50 * Math.pow(2, attempt);

        await new Promise(resolve => setTimeout(resolve, delay));

        continue;
      }

      const order = await db.query(
        "INSERT INTO orders(product_id,quantity_ordered,user_id,status) VALUES($1,$2,$3,$4) RETURNING id",
        [productId, quantity, userId, "SUCCESS"]
      );

      return res.status(201).json({
        orderId: order.rows[0].id,
        productId,
        quantityOrdered: quantity,
        stockRemaining: newStock,
        newVersion
      });

    } catch (error) {

      console.error(error);

      return res.status(500).json({
        error: "Order failed"
      });
    }

  }

  await db.query(
    "INSERT INTO orders(product_id,quantity_ordered,user_id,status) VALUES($1,$2,$3,$4)",
    [productId, quantity, userId, "FAILED_CONFLICT"]
  );

  return res.status(409).json({
    error: "Failed to place order due to concurrent modification. Please try again."
  });

});


/*
---------------------------------------------------
ORDER STATS
GET /api/orders/stats
---------------------------------------------------
*/
router.get("/stats", async (req, res) => {

  try {

    const total = await db.query("SELECT COUNT(*) FROM orders");

    const success = await db.query(
      "SELECT COUNT(*) FROM orders WHERE status='SUCCESS'"
    );

    const outOfStock = await db.query(
      "SELECT COUNT(*) FROM orders WHERE status='FAILED_OUT_OF_STOCK'"
    );

    const conflict = await db.query(
      "SELECT COUNT(*) FROM orders WHERE status='FAILED_CONFLICT'"
    );

    res.json({
      totalOrders: parseInt(total.rows[0].count),
      successfulOrders: parseInt(success.rows[0].count),
      failedOutOfStock: parseInt(outOfStock.rows[0].count),
      failedConflict: parseInt(conflict.rows[0].count)
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Stats error"
    });

  }

});


/*
---------------------------------------------------
GET ORDER BY ID
GET /api/orders/:id
---------------------------------------------------
*/
router.get("/:id", async (req, res) => {

  const orderId = req.params.id;

  try {

    const result = await db.query(
      "SELECT * FROM orders WHERE id=$1",
      [orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Order not found"
      });
    }

    res.json(result.rows[0]);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Server error"
    });

  }

});


module.exports = router;