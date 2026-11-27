# Working on Teeny Arcade

- Use one-test-at-a-time red, green, refactor for every new behavior, including React UI. Write one new test, run it, and observe the intended failure. Implement only enough to make it pass, rerun it, and refactor only if useful. Rerun after refactoring. Keep evidence of the red and green runs. Never batch tests or attach them retroactively.
- Use Vitest and React Testing Library for UI behavior. Exercise multiplayer through independent browser sessions against the real local Cloudflare Worker and PartyServer. Run the full local CI-equivalent suite and check browser bundle sizes.
- Preserve TypeScript, Vite, the native Oxc React Compiler, TanStack Router with its lazy room route, room-scoped Zustand, pnpm, and mise.
- Organize by feature and game. Keep UI and rules in separate, small modules. Use a typed protocol, server authority, and seat-private state where applicable. Share only logic that has genuine multiple callers. Avoid shared game frameworks, singleton state, and speculative abstractions.
