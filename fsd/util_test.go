package fsd

import (
	"context"
	"fmt"
	"testing"
)

// TestCountFields verifies the countFields function.
func TestCountFields(t *testing.T) {
	tests := []struct {
		packet []byte
		want   int
	}{
		{[]byte(""), 1},
		{[]byte("abc"), 1},
		{[]byte("a:b"), 2},
		{[]byte("a:b:c"), 3},
		{[]byte("a:b:"), 3},
		{[]byte(":a:b"), 3},
		{[]byte(":"), 2},
	}
	for _, tt := range tests {
		got := countFields(tt.packet)
		if got != tt.want {
			t.Errorf("countFields(%q) = %d, want %d", tt.packet, got, tt.want)
		}
	}
}

// TestGetField verifies the getField function.
func TestGetField(t *testing.T) {
	tests := []struct {
		packet []byte
		index  int
		want   string
	}{
		{[]byte("a:b:c"), 0, "a"},
		{[]byte("a:b:c"), 1, "b"},
		{[]byte("a:b:c"), 2, "c"},
		{[]byte("a:"), 0, "a"},
		{[]byte("a:"), 1, ""},
		{[]byte("a:"), 2, ""},
		{[]byte(":a"), 0, ""},
		{[]byte(":a"), 1, "a"},
		{[]byte(""), 0, ""},
		{[]byte(""), 1, ""},
		{[]byte("a"), 0, "a"},
	}
	for _, tt := range tests {
		got := string(getField(tt.packet, tt.index))
		if got != tt.want {
			t.Errorf("getField(%q, %d) = %q, want %q", tt.packet, tt.index, got, tt.want)
		}
	}
}

// TestParsePrimaryFrequency verifies the parsePrimaryFrequency function.
func TestParsePrimaryFrequency(t *testing.T) {
	tests := []struct {
		field string
		want  string
	}{
		{"22800", "122.800"},
		{"28550", "128.550"},
		{"18005", "118.005"},
		{"99998", "199.998"},
		{"19600&20950&20150", "119.600"},
		{"", ""},
		{"&22800", ""},
		{"2280", ""},
		{"122800", ""},
		{"22.80", ""},
	}
	for _, tt := range tests {
		got := parsePrimaryFrequency([]byte(tt.field))
		if got != tt.want {
			t.Errorf("parsePrimaryFrequency(%q) = %q, want %q", tt.field, got, tt.want)
		}
	}
}

// TestHandleATCPositionFrequency verifies that ATC position updates set the client's frequency.
func TestHandleATCPositionFrequency(t *testing.T) {
	s := &Server{postOffice: newPostOffice()}
	client := newClient(context.Background(), nil, nil, loginData{
		callsign:      "EWR_P_APP",
		isAtc:         true,
		networkRating: NetworkRatingStudent3,
	})

	for _, tt := range []struct{ field, want string }{
		{"28550", "128.550"},
		{"19600&20950", "119.600"},
	} {
		s.handleATCPosition(client, []byte("%EWR_P_APP:"+tt.field+":5:150:4:40.67317:-74.18533:0\r\n"))
		if got := client.frequency.Load(); got != tt.want {
			t.Errorf("frequency = %q, want %q", got, tt.want)
		}
	}
}

func TestPitchBankHeading(t *testing.T) {
	pitch, bank, heading := pitchBankHeading(4261294148)
	fmt.Println(pitch)
	fmt.Println(bank)
	fmt.Println(heading)
}
