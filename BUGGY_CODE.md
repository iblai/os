# Buggy Code Documentation

This file tracks failing tests that indicate bugs in the codebase.

## Failing Tests (as of 2026-01-19)

### 1. `hooks/__tests__/use-mentor-time-tracking.test.tsx`

**Test:** `useMentorTimeTrackingConfig > getTenantKey > returns undefined when tenant key is not present`

**Issue:** Expected `getTenantKey()` to return `undefined` but it returns an empty string `""`.

**File:** `hooks/use-mentor-time-tracking.tsx`

---

## Summary

- **Total failing tests:** 1
- **Files with bugs:** 1
  - `hooks/use-mentor-time-tracking.tsx`
