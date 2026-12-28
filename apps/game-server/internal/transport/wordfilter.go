package transport

import (
	"strings"
	"unicode"
)

// wordFilter che từ xấu bằng dấu * (owner 2026-12-28: có, nhưng cơ bản). Danh sách ở data/social/banned_words.json.
// Khớp nguyên từ và có phân biệt dấu: thà sót vài cách viết lách còn hơn che oan "lợn", "các", "buổi".
type wordFilter struct {
	bad     map[string]bool
	longest int // số từ của cụm dài nhất
}

type wordAt struct {
	key      string
	from, to int // vị trí trong []rune
}

// tokens tách các chuỗi chữ/số; mọi thứ khác ("đ.m", "đ-m") đều là chỗ ngắt.
func tokens(text []rune) (out []wordAt) {
	for i := 0; i < len(text); {
		if !unicode.IsLetter(text[i]) && !unicode.IsDigit(text[i]) {
			i++
			continue
		}
		j := i
		for j < len(text) && (unicode.IsLetter(text[j]) || unicode.IsDigit(text[j]) || unicode.IsMark(text[j])) {
			j++
		}
		out = append(out, wordAt{squeeze(text[i:j]), i, j})
		i = j
	}
	return out
}

// squeeze đổi về chữ thường và rút chữ kéo dài từ ba lần trở lên ("vclll" → "vcl").
func squeeze(word []rune) string {
	var b strings.Builder
	for i := 0; i < len(word); {
		r, j := unicode.ToLower(word[i]), i
		for j < len(word) && unicode.ToLower(word[j]) == r {
			j++
		}
		n := j - i
		if n >= 3 {
			n = 1
		}
		for range n {
			b.WriteRune(r)
		}
		i = j
	}
	return b.String()
}

func newWordFilter(words []string) wordFilter {
	f := wordFilter{bad: map[string]bool{}}
	for _, w := range words {
		var keys []string
		for _, t := range tokens([]rune(w)) {
			keys = append(keys, t.key)
		}
		if len(keys) > 0 {
			f.bad[strings.Join(keys, " ")] = true
			f.longest = max(f.longest, len(keys))
		}
	}
	return f
}

func (f wordFilter) mask(text string) string {
	if len(f.bad) == 0 {
		return text
	}
	runes := []rune(text)
	ts := tokens(runes)
	for i := range ts {
		key := ""
		for n := 0; n < f.longest && i+n < len(ts); n++ {
			if n > 0 {
				key += " "
			}
			key += ts[i+n].key
			if !f.bad[key] {
				continue
			}
			for _, t := range ts[i : i+n+1] {
				for k := t.from; k < t.to; k++ {
					runes[k] = '*'
				}
			}
		}
	}
	return string(runes)
}
