# Viber MCP Integrations

These examples run Viber MCP locally from this repository.

## Cursor

Add a Viber MCP server entry that launches the local dev server:

```json
{
  "mcpServers": {
    "viber": {
      "command": "npm",
      "args": ["run", "dev"],
      "cwd": "/Users/elliotlau/Documents/Viber"
    }
  }
}
```

After building, you can run the compiled server directly:

```json
{
  "mcpServers": {
    "viber": {
      "command": "node",
      "args": ["/Users/elliotlau/Documents/Viber/dist/cli.js"],
      "cwd": "/Users/elliotlau/Documents/Viber"
    }
  }
}
```

## Claude Code

Use the same stdio command shape:

```json
{
  "mcpServers": {
    "viber": {
      "command": "npm",
      "args": ["run", "dev"],
      "cwd": "/Users/elliotlau/Documents/Viber"
    }
  }
}
```

## OpenCode

Configure OpenCode with the local stdio command:

```json
{
  "mcpServers": {
    "viber": {
      "command": "npm",
      "args": ["run", "dev"],
      "cwd": "/Users/elliotlau/Documents/Viber"
    }
  }
}
```

## Shared Database Path

Set `VIBER_DB_PATH` if you want all local clients to use the same database regardless of launch directory:

```json
{
  "mcpServers": {
    "viber": {
      "command": "npm",
      "args": ["run", "dev"],
      "cwd": "/Users/elliotlau/Documents/Viber",
      "env": {
        "VIBER_DB_PATH": "/Users/elliotlau/Documents/Viber/.viber/viber.db"
      }
    }
  }
}
```
