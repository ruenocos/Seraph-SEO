import { connectorRegistry } from '../registry';
import type { Connector, ConnectorStatus } from '../registry';
import { testConnection } from './client';

const wordpressConnector: Connector = {
  async connect() {
    // no-op for HTTP connectors
  },
  async test(): Promise<ConnectorStatus> {
    if (
      !process.env.WP_BASE_URL ||
      !process.env.WP_USERNAME ||
      !process.env.WP_APP_PASSWORD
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
    return wordpressConnector.test();
  },
};

connectorRegistry['wordpress'] = wordpressConnector;
export { wordpressConnector };
