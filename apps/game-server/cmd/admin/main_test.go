package main

import (
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"testing"
)

func TestGrantSpecValidation(t *testing.T) {
	c, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	ok := GrantSpec{GrantID: "g1", Account: "p00_a", Items: map[string]int{"potion": 10}, Crystals: 20, Reason: "test"}
	if err := ok.Validate(c, false); err != nil {
		t.Fatal(err)
	}
	bad := map[string]GrantSpec{
		"thiếu lý do":         {GrantID: "g", Account: "a", Crystals: 1},
		"vượt trần":           {GrantID: "g", Account: "a", Crystals: 5000, Reason: "x"},
		"item lạ":             {GrantID: "g", Account: "a", Items: map[string]int{"nope": 1}, Reason: "x"},
		"không cấp gì":        {GrantID: "g", Account: "a", Reason: "x"},
		"pet vượt cấp sao":    {GrantID: "g", Account: "a", Pets: []mail.GrantPet{{SpeciesID: "species_0071", Level: 500}}, Reason: "x"},
		"không có người nhận": {GrantID: "g", Crystals: 1, Reason: "x"},
	}
	for name, g := range bad {
		if g.Validate(c, false) == nil {
			t.Fatalf("%s: phải bị từ chối", name)
		}
	}
	if (GrantSpec{GrantID: "g", Account: "a", Crystals: 5000, Reason: "x"}).Validate(c, true) != nil {
		t.Fatal("--force cho phép vượt trần")
	}
}
