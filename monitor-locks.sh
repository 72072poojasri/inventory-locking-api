#!/bin/bash

PG_USER="user"
PG_DB="inventory_db"

while true
do
  echo "-----------------------------------"
  echo "Active Locks at $(date)"
  echo "-----------------------------------"

  docker exec -it inventory-locking-api-db-1 psql -U $PG_USER -d $PG_DB -c \
  "SELECT relation::regclass, locktype, mode, granted 
   FROM pg_locks 
   WHERE pid IN (
     SELECT pid FROM pg_stat_activity 
     WHERE datname = '$PG_DB'
   );"

  sleep 2
done