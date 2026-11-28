import { JsonViewer } from '@fibrae/semi-ui-react';

const value = JSON.stringify({ jsonProbeKey: 'json-probe-value', n: 1 }, null, 2);

export default function Heavy() {
    return <JsonViewer id="probe-json" value={value} width={400} height={120} />;
}
