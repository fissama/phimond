package persistence

import (
	"context"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"
)

func TestLatestMigrationMatchesFiles(t *testing.T) {
	files, err := filepath.Glob("../../../../migrations/*.sql")
	if err != nil || len(files) == 0 {
		t.Fatal("không thấy migrations", err)
	}
	sort.Strings(files)
	if got := filepath.Base(files[len(files)-1]); got != latestMigration {
		t.Fatalf("latestMigration = %s nhưng file mới nhất là %s", latestMigration, got)
	}
}

// Database mới migrate tới 003 (đúng tình trạng v1.1.1): server phải từ chối mở; migrate xong thì mở được.
func TestOpenRefusesUnmigratedDatabase(t *testing.T) {
	if os.Getenv("MYSQL_TEST") != "1" {
		t.Skip("MYSQL_TEST=1 required")
	}
	cfg, err := ConfigFromEnv()
	if err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	db, err := Open(ctx, cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	tx, err := db.DB.BeginTx(ctx, nil) // chỉ xoá trong transaction rồi hoàn lại, không đụng schema thử đang dùng chung
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	if err := verifyMigrated(ctx, tx); err != nil {
		t.Fatal("đã migrate thì phải mở được:", err)
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM schema_migrations WHERE version=?", latestMigration); err != nil {
		t.Fatal(err)
	}
	if err := verifyMigrated(ctx, tx); err == nil || !strings.Contains(err.Error(), "-migrate") {
		t.Fatalf("thiếu migration phải bị chặn kèm cách sửa: %v", err)
	}
}
