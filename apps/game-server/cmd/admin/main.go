// Command phimond-admin: công cụ quản trị tối thiểu (P19, D34) — cấp quà vào hòm thư người chơi.
//
// Mặc định CHẠY THỬ (chỉ in), chỉ ghi khi có --apply. Mỗi lệnh có grant id; chạy lại cùng id không gửi
// lần hai. Ghi ledger admin_grants + thư trong một transaction, không đụng dữ liệu nhân vật (người chơi
// đang online vẫn an toàn). Cấu hình MySQL đọc từ biến môi trường như server (không in ra).
//
//	phimond-admin grant --account <username> --slot 0 --item potion=10 --crystals 20 --reason "..." --operator owner [--apply]
//	phimond-admin grant --character <id> --pet species_0071:1 --reason "..." --operator owner --apply
//	phimond-admin mail --account <username> --slot 0
//
// Hướng dẫn: apps/game-server/cmd/admin/README.md
package main

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"os"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"phimond/server/internal/persistence"
	"strconv"
	"strings"
	"time"
)

// Trần mỗi lệnh chống gõ nhầm; vượt trần cần --force.
const (
	maxCrystals = 1000
	maxGold     = 100000
	maxItem     = 999
	maxPets     = 3
)

type multi []string

func (m *multi) String() string     { return strings.Join(*m, ",") }
func (m *multi) Set(v string) error { *m = append(*m, v); return nil }

func main() {
	if len(os.Args) < 2 {
		usage()
		os.Exit(2)
	}
	var err error
	switch os.Args[1] {
	case "grant":
		err = grant(os.Args[2:])
	case "mail":
		err = listMail(os.Args[2:])
	default:
		usage()
		os.Exit(2)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "LỖI:", err)
		os.Exit(1)
	}
}

func usage() {
	fmt.Fprintln(os.Stderr, "Dùng: phimond-admin grant|mail [cờ]   (xem apps/game-server/cmd/admin/README.md)")
}

func randomID() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return time.Now().UTC().Format("20060102") + "_" + hex.EncodeToString(b)
}

// GrantSpec là nội dung một lệnh cấp (dùng chung cho cờ và file).
type GrantSpec struct {
	GrantID   string          `json:"grant_id"`
	Character string          `json:"character,omitempty"`
	Account   string          `json:"account,omitempty"`
	Slot      int             `json:"slot"`
	Items     map[string]int  `json:"items,omitempty"`
	Crystals  int             `json:"crystals,omitempty"`
	Gold      int             `json:"gold,omitempty"`
	Pets      []mail.GrantPet `json:"pets,omitempty"`
	Title     string          `json:"title,omitempty"`
	Body      string          `json:"body,omitempty"`
	Reason    string          `json:"reason"`
}

// Validate kiểm allowlist nguồn admin và trần mỗi lệnh.
func (g GrantSpec) Validate(c *content.Catalog, force bool) error {
	if strings.TrimSpace(g.Reason) == "" {
		return errors.New("--reason bắt buộc")
	}
	if g.Character == "" && g.Account == "" {
		return errors.New("cần --character hoặc --account + --slot")
	}
	if g.Slot < 0 || g.Slot > 2 {
		return errors.New("--slot phải 0..2")
	}
	if len(g.GrantID) == 0 || len(g.GrantID) > 58 {
		return errors.New("grant id 1..58 ký tự")
	}
	empty := g.Crystals == 0 && g.Gold == 0 && len(g.Pets) == 0
	for id, n := range g.Items {
		it, ok := c.Items[id]
		if !ok {
			return fmt.Errorf("vật phẩm %q không có", id)
		}
		if !it.HasSource("admin") {
			return fmt.Errorf("vật phẩm %s không cho phép nguồn admin", id)
		}
		if n < 1 || (n > maxItem && !force) {
			return fmt.Errorf("%s ×%d ngoài khoảng 1..%d (dùng --force nếu chắc)", id, n, maxItem)
		}
		empty = false
	}
	if g.Crystals < 0 || g.Gold < 0 {
		return errors.New("không cấp số âm")
	}
	if !force && (g.Crystals > maxCrystals || g.Gold > maxGold || len(g.Pets) > maxPets) {
		return fmt.Errorf("vượt trần mỗi lệnh (Tinh Thạch %d, vàng %d, pet %d); dùng --force nếu chắc", maxCrystals, maxGold, maxPets)
	}
	for _, p := range g.Pets {
		s, ok := c.Species[p.SpeciesID]
		if !ok || p.Level < 1 || p.Level > c.Rules.LevelCap(s.Star) {
			return fmt.Errorf("pet %s cấp %d không hợp lệ", p.SpeciesID, p.Level)
		}
	}
	if empty {
		return errors.New("lệnh không cấp gì")
	}
	return nil
}

func parseItems(list []string) (map[string]int, error) {
	out := map[string]int{}
	for _, v := range list {
		k, n, ok := strings.Cut(v, "=")
		q, err := strconv.Atoi(n)
		if !ok || err != nil {
			return nil, fmt.Errorf("--item %q phải dạng id=số", v)
		}
		out[k] += q
	}
	return out, nil
}

func parsePets(list []string) ([]mail.GrantPet, error) {
	var out []mail.GrantPet
	for _, v := range list {
		sp, lv, ok := strings.Cut(v, ":")
		n, err := strconv.Atoi(lv)
		if !ok || err != nil {
			return nil, fmt.Errorf("--pet %q phải dạng species_xxxx:cấp", v)
		}
		out = append(out, mail.GrantPet{SpeciesID: sp, Level: n})
	}
	return out, nil
}

func grant(args []string) error {
	fs := flag.NewFlagSet("grant", flag.ContinueOnError)
	var items, pets multi
	spec := GrantSpec{}
	fs.StringVar(&spec.Character, "character", "", "id nhân vật")
	fs.StringVar(&spec.Account, "account", "", "username tài khoản")
	fs.IntVar(&spec.Slot, "slot", 0, "ô nhân vật 0..2 (với --account)")
	fs.Var(&items, "item", "id=số lượng (lặp được)")
	fs.Var(&pets, "pet", "species_xxxx:cấp (lặp được)")
	fs.IntVar(&spec.Crystals, "crystals", 0, "Tinh Thạch")
	fs.IntVar(&spec.Gold, "gold", 0, "vàng")
	fs.StringVar(&spec.Title, "title", "Quà từ ban quản trị", "tiêu đề thư")
	fs.StringVar(&spec.Body, "body", "", "nội dung thư")
	fs.StringVar(&spec.Reason, "reason", "", "lý do (bắt buộc, ghi ledger)")
	fs.StringVar(&spec.GrantID, "grant-id", "", "khóa chống gửi trùng (tự sinh nếu thiếu)")
	operator := fs.String("operator", "", "người chạy lệnh (bắt buộc)")
	file := fs.String("file", "", "file JSON: mảng GrantSpec để cấp hàng loạt")
	apply := fs.Bool("apply", false, "ghi thật (mặc định chỉ chạy thử)")
	force := fs.Bool("force", false, "cho phép vượt trần mỗi lệnh")
	dataDir := fs.String("data", envOr("GAME_DATA_DIR", "../../data"), "thư mục data (để kiểm allowlist)")
	if err := fs.Parse(args); err != nil {
		return err
	}
	if *operator == "" {
		return errors.New("--operator bắt buộc")
	}
	catalog, err := content.Load(*dataDir)
	if err != nil {
		return fmt.Errorf("nạp catalog: %w", err)
	}
	var specs []GrantSpec
	if *file != "" {
		b, err := os.ReadFile(*file)
		if err != nil {
			return err
		}
		if err = json.Unmarshal(b, &specs); err != nil {
			return fmt.Errorf("%s: %w", *file, err)
		}
		for i := range specs {
			if specs[i].GrantID == "" {
				return fmt.Errorf("file: mục %d thiếu grant_id (bắt buộc khi cấp hàng loạt để chạy lại an toàn)", i)
			}
			if specs[i].Title == "" {
				specs[i].Title = "Quà từ ban quản trị"
			}
		}
	} else {
		if spec.Items, err = parseItems(items); err != nil {
			return err
		}
		if spec.Pets, err = parsePets(pets); err != nil {
			return err
		}
		if spec.GrantID == "" {
			spec.GrantID = randomID()
		}
		specs = []GrantSpec{spec}
	}
	for _, s := range specs {
		if err := s.Validate(catalog, *force); err != nil {
			return fmt.Errorf("grant %s: %w", s.GrantID, err)
		}
	}
	cfg, err := persistence.ConfigFromEnv()
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()
	store, err := persistence.Open(ctx, cfg)
	if err != nil {
		return err
	}
	defer store.Close()
	for _, s := range specs {
		charID := s.Character
		if charID == "" {
			if charID, _, err = store.ResolveCharacter(ctx, s.Account, s.Slot); err != nil {
				return err
			}
		} else if _, err = store.CharacterState(ctx, charID); err != nil {
			return err
		}
		att := mail.Attachments{Items: s.Items, Crystals: s.Crystals, Gold: s.Gold, GrantPets: s.Pets}
		desc, _ := json.Marshal(att)
		if !*apply {
			fmt.Printf("CHẠY THỬ grant=%s → nhân vật %s: %s (lý do: %s). Thêm --apply để gửi.\n", s.GrantID, charID, desc, s.Reason)
			continue
		}
		sent, err := store.GrantMail(ctx, persistence.Grant{ID: s.GrantID, Operator: *operator, Reason: s.Reason, CharacterID: charID, Title: s.Title, Body: s.Body, Attach: att})
		if err != nil {
			return fmt.Errorf("grant %s: %w", s.GrantID, err)
		}
		if sent {
			fmt.Printf("ĐÃ GỬI grant=%s → nhân vật %s: %s\n", s.GrantID, charID, desc)
		} else {
			fmt.Printf("BỎ QUA grant=%s: đã gửi trước đó (không gửi lần hai)\n", s.GrantID)
		}
	}
	return nil
}

func listMail(args []string) error {
	fs := flag.NewFlagSet("mail", flag.ContinueOnError)
	charID := fs.String("character", "", "id nhân vật")
	account := fs.String("account", "", "username")
	slot := fs.Int("slot", 0, "ô 0..2")
	if err := fs.Parse(args); err != nil {
		return err
	}
	cfg, err := persistence.ConfigFromEnv()
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
	defer cancel()
	store, err := persistence.Open(ctx, cfg)
	if err != nil {
		return err
	}
	defer store.Close()
	id := *charID
	if id == "" {
		if id, _, err = store.ResolveCharacter(ctx, *account, *slot); err != nil {
			return err
		}
	}
	rows, err := store.ListMail(ctx, id, 20)
	if err != nil {
		return err
	}
	for _, r := range rows {
		state := "CHƯA NHẬN"
		if r.ClaimedAt != nil {
			state = "đã nhận " + r.ClaimedAt.Format(time.RFC3339)
		}
		att, _ := json.Marshal(r.Attach)
		fmt.Printf("%s  %-16s %-10s %s  %s  %s\n", r.CreatedAt.Format(time.RFC3339), r.Kind, state, r.ID, r.Title, att)
	}
	return nil
}

func envOr(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}
