// Copyright (c) 2026 Tigera, Inc. All rights reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package names

// TierCache counts how many policies use each tier.
type TierCache struct {
	tiers map[string]int
}

func NewTierCache() *TierCache {
	return &TierCache{tiers: map[string]int{}}
}

// Record adds one policy to the count of its tier.
func (c *TierCache) Record(policy any) {
	tier, _ := TierFromPolicy(policy)
	c.tiers[tier]++
}

// Count returns the number of policies recorded for a tier.
func (c *TierCache) Count(tier string) int {
	return c.tiers[tier]
}
