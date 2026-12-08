import { configure } from "@testing-library/react";

// Testing Library waits 1s for something to appear by default. That is plenty on a developer's machine and
// not on a loaded CI runner, where a click can take longer than that to show its result and a correct test
// then fails. A wait ends as soon as its condition holds, so a longer limit costs a passing test nothing.
configure({ asyncUtilTimeout: 5000 });
