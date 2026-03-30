# Interview-Copilot Bridge Integration

This project can attach a local [Interview-Copilot](/D:/Projects/Interview-Copilot) bridge to Kunpeng as a live external claw.

## Manual Flow

1. Start Kunpeng:

```bash
corepack pnpm kunpeng server start
```

2. Start the Interview-Copilot bridge from [D:\Projects\Interview-Copilot\bridge](/D:/Projects/Interview-Copilot/bridge):

```bash
npm run dev
```

3. Attach the bridge claw:

```bash
corepack pnpm kunpeng bridge interview-copilot --bridge ws://127.0.0.1:3001
```

4. Start dashboard:

```bash
corepack pnpm dashboard:dev
```

## One-Click Windows Flow

From [D:\Projects\Kunpeng-agents](/D:/Projects/Kunpeng-agents):

```bash
corepack pnpm dev:interview-copilot:start
```

This opens separate terminal windows for:

- Kunpeng coordination server
- Interview-Copilot bridge
- Kunpeng bridge claw
- Dashboard dev server

## Notes

- Default bridge URL: `ws://127.0.0.1:3001`
- Default coordination URL: `ws://127.0.0.1:8080`
- Default dashboard URL: `http://127.0.0.1:4173`
- If the bridge uses `BRIDGE_TOKEN`, pass the same token to the Kunpeng bridge claw or edit the PowerShell script parameters.
