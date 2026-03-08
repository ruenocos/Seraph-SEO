import { Badge } from '@/components/ui/badge';
import type { ConnectorStatus } from '@/connectors/registry';

interface ConnectorBadgeProps {
  status: ConnectorStatus;
}

export function ConnectorBadge({ status }: ConnectorBadgeProps) {
  if (status === 'ok') {
    return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Connected</Badge>;
  }
  if (status === 'error') {
    return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Error</Badge>;
  }
  return <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-100">Not configured</Badge>;
}
