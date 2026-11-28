import { en_US } from '@fibrae/semi-ui-react/locale';
import { SemiPage } from '../../app/semi-page';

// A route module with a default export is a client component route
export default function ClientDefault() {
    return <SemiPage locale={en_US} />;
}
