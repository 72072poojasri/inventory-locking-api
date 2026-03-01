#!/bin/bash

ENDPOINT=$1
PRODUCT_ID=1
QUANTITY=10

if [ -z "$ENDPOINT" ]; then
  echo "Usage: ./concurrent-test.sh <pessimistic|optimistic>"
  exit 1
fi

URL="http://localhost:8080/api/orders/$ENDPOINT"

echo "Resetting product stock..."
curl -X POST http://localhost:8080/api/products/reset

echo ""
echo "Starting concurrent test on $URL..."

for i in {1..20}
do
  curl -X POST $URL \
  -H "Content-Type: application/json" \
  -d "{\"productId\": $PRODUCT_ID, \"quantity\": $QUANTITY, \"userId\": \"user$i\"}" &

  sleep 0.05
done

wait

echo ""
echo "Test finished"

echo ""
echo "Order statistics:"
curl http://localhost:8080/api/orders/stats