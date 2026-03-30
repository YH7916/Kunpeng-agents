# Kunpeng Demo Guide

## Quick Start

```bash
# Install dependencies
corepack pnpm install

# Run the interactive demo
corepack pnpm dashboard:demo

# Open http://127.0.0.1:3000
```

## What You'll See

### 1. Flock Visualization (Top of Homepage)

Interactive canvas showing agents as birds:

- **Kun Mode** (Green): Agents explore independently, loose formation
- **Peng Mode** (Blue): Agents form tight V-formation, connections visible
- **Roost Mode**: Agents settle and archive

**Try the buttons** to switch modes and watch the flock reorganize in real-time!

### 2. Signal Wall

Live metrics showing:
- Active runs across different modes
- Approval queue status
- Mode distribution (Kun/Peng/Roost mix)

### 3. Run Registry

Browse all runs with filtering by:
- Approval status (pending/approved/rejected)
- Mode (Kun/Peng/Roost)
- Target (local-demo/local-studio)

### 4. Replay View

Click any run to see:
- Complete timeline with mode transitions
- Lead wing changes with scores
- Artifact lineage and dependencies
- Manual approval workflow

## Key Features to Showcase

1. **Emergent Leadership**: Watch how lead wing changes based on task pressure
2. **Mode Transitions**: See the system shift from exploration (Kun) → convergence (Peng) → completion (Roost)
3. **Artifact Flow**: No agent-to-agent chat, only structured artifact production
4. **Visual Replay**: Every decision is traceable and explainable

## Recording a Demo GIF

```bash
# Start the demo
corepack pnpm dashboard:demo

# Use screen recording tool to capture:
# 1. Flock visualization switching modes (10s)
# 2. Signal wall showing live metrics (5s)
# 3. Opening a replay to show timeline (10s)
# Total: ~30 seconds
```

Recommended tools:
- **Windows**: ScreenToGif
- **Mac**: Kap
- **Linux**: Peek

Target: < 5MB GIF for fast GitHub loading
