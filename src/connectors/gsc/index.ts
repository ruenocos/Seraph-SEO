import { connectorRegistry } from '../registry';
import type { Connector, ConnectorStatus } from '../registry';
import { testConnection } from './client';

const gscConnector: Connector = {
  async connect() {
    // no-op
  },
  async test(): Promise<ConnectorStatus> {
    if (
      !process.env.GOOGLE_CLIENT_ID ||
      !process.env.GOOGLE_CLIENT_SECRET ||
      !process.env.GOOGLE_REFRESH_TOKEN
    ) {
      return 'unconfigured';
    }
    try {
      const ok = await testConnection();
      return ok ? 'ok' : 'error';
    } catch {
      return 'error';
    }
  },
  async disconnect() {
    // no-op
  },
  async getStatus(): Promise<ConnectorStatus> {
    return gscConnector.test();
  },
};

connectorRegistry['gsc'] = gscConnector;
export { gscConnector };
