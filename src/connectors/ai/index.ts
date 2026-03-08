import { connectorRegistry } from '../registry';
import type { Connector, ConnectorStatus } from '../registry';

const aiConnector: Connector = {
  async connect() {},
  async test(): Promise<ConnectorStatus> {
    const defaultProvider = process.env.DEFAULT_AI_PROVIDER ?? 'anthropic';
    if (defaultProvider === 'openai') {
      if (!process.env.OPENAI_API_KEY) return 'unconfigured';
    } else {
      if (!process.env.ANTHROPIC_API_KEY) return 'unconfigured';
    }
    // Don't make a live API call for status check — just verify keys present
    return 'ok';
  },
  async disconnect() {},
  async getStatus(): Promise<ConnectorStatus> {
    return aiConnector.test();
  },
};

connectorRegistry['ai'] = aiConnector;
export { aiConnector };
