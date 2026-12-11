package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"phimond/server/internal/devstore"
	"phimond/server/internal/mail"
	"sync/atomic"
)

var grantSeq atomic.Int64

// serveGrant: cổng cấp đồ chỉ cho dev/e2e (devserver), gửi thư quản trị cho một nhân vật.
func serveGrant(addr string, store *devstore.Store) {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /grant", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			CharacterID string         `json:"character_id"`
			Gold        int            `json:"gold"`
			Crystals    int            `json:"crystals"`
			Items       map[string]int `json:"items"`
			// P03: linh thú tặng kèm (kiểm thử danh sách/kho).
			Pets []mail.GrantPet `json:"pets"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.CharacterID == "" {
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		n := grantSeq.Add(1)
		d := mail.Draft{ID: fmt.Sprintf("devgrant_%d", n), CharacterID: req.CharacterID, Kind: mail.KindAdmin, SourceKey: fmt.Sprintf("devgrant:%d", n),
			Title: "Quà thử nghiệm", Body: "Đồ cấp cho kiểm thử (devserver).", MustDeliver: true,
			Attach: mail.Attachments{Gold: req.Gold, Crystals: req.Crystals, Items: req.Items, GrantPets: req.Pets}}
		if err := store.InsertMail(context.Background(), d); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ok":true,"mail_id":"` + d.ID + `"}`))
	})
	log.Printf("DEVSERVER: cổng cấp đồ thử nghiệm ở %s", addr)
	if err := http.ListenAndServe(addr, mux); err != nil {
		log.Printf("grant: %v", err)
	}
}
