package main

import (
	"sync"
	"time"
)

// rateLimiter allows bursts of up to max events, and regains one every interval.
//
// Limits are shared by all callers: requests arrive through proxies, so client addresses can't be trusted.
type rateLimiter struct {
	mu       sync.Mutex
	tokens   float64
	max      float64
	interval time.Duration
	last     time.Time
}

func newRateLimiter(max int, interval time.Duration) *rateLimiter {
	return &rateLimiter{tokens: float64(max), max: float64(max), interval: interval, last: time.Now()}
}

func (l *rateLimiter) allow() bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	l.tokens = min(l.max, l.tokens+float64(now.Sub(l.last))/float64(l.interval))
	l.last = now
	if l.tokens < 1 {
		return false
	}
	l.tokens--
	return true
}
