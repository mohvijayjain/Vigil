# Errors

## 1. Champion model files are missing (blocks retraining)

The promotion step has to load the current Champion (version 4) to compare against. The registry has an entry for it, but its model files aren't on the server: the MLflow artifact backup used in the migration was empty (87 bytes).

```
mlflow.exceptions.MlflowException: No such artifact: ''
RuntimeError: Could not load Champion version 4
```

## 2. Database schema is out of date (failure not recorded)

The restored database predates migration `001_retraining_events_status.sql`, so the `status` and `error_message` columns don't exist. The failure couldn't be saved, which is why the Retraining page shows no new event.

```
psycopg2.errors.UndefinedColumn: column "status" of relation "retraining_events" does not exist
```
