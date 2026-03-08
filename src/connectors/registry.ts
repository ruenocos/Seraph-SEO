export type ConnectorStatus = 'ok' | 'error' | 'unconfigured';

export interface Connector {
  connect(): Promise<void>;
  test(): Promise<ConnectorStatus>;
  disconnect(): Promise<void>;
  getStatus(): Promise<ConnectorStatus>;
}

// Registry is populated by each connector at module load time.
// Phase 2 agents will import and register connectors here.
export const connectorRegistry: Record<string, Connector> = {};
