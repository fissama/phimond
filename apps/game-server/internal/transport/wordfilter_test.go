package transport

import (
	"testing"

	"phimond/server/internal/content"
)

func TestWordFilterMasksWholeWordsOnly(t *testing.T) {
	cat, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	if len(cat.BannedWords) == 0 {
		t.Fatal("chưa nạp danh sách từ")
	}
	f := newWordFilter(cat.BannedWords)
	for in, want := range map[string]string{
		"ĐỊT mẹ":         "*** mẹ",
		"đ.m nó":         "*.* nó",
		"vclllll thật":   "******* thật",
		"đồ   chó!":      "**   ***!",
		"What the FUCK?": "What the ****?",
		"bán lợn, mua các loại buổi sáng, đi đâu đó": "bán lợn, mua các loại buổi sáng, đi đâu đó",
		"con chó của tôi đẻ":                         "con chó của tôi đẻ",
		"Shitake, 5 dm, đít ong":                     "Shitake, 5 dm, đít ong",
		"đụng quái rồi 🐉":                            "đụng quái rồi 🐉",
	} {
		if got := f.mask(in); got != want {
			t.Errorf("%q → %q, muốn %q", in, got, want)
		}
	}
	if got := newWordFilter(nil).mask("đm"); got != "đm" {
		t.Error("không có danh sách thì để nguyên", got)
	}
}
