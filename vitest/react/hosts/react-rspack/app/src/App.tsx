import { useEffect, useState } from 'react';
import { Button, Modal, Select } from '@fibrae/semi-ui-react';

const options = [
    { value: 'a', label: 'OptA' },
    { value: 'b', label: 'OptB' },
    { value: 'c', label: 'OptC' },
];

export function App() {
    const [modal, setModal] = useState(false);
    // Set from an effect, so it exists only once React has mounted
    useEffect(() => {
        document.body.dataset.hydrated = '';
    }, []);
    return (
        <>
            <Button id="btn-primary" type="primary" theme="solid">
                Primary
            </Button>
            <Button id="btn-modal" onClick={() => setModal(true)}>
                Open Modal
            </Button>
            <Select id="select-probe" defaultValue="b" optionList={options} style={{ width: 200 }} />
            <Modal title="ModalTitle" visible={modal} onCancel={() => setModal(false)} onOk={() => setModal(false)}>
                ModalBody
            </Modal>
        </>
    );
}
