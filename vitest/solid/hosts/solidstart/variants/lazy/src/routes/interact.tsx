import { createSignal } from 'solid-js';
import { Button, Modal, Select, Toast, Tooltip } from '@fibrae/semi-ui-solid';

export default function Interact() {
    const [visible, setVisible] = createSignal(false);
    return (
        <main>
            <Button id="btn-primary" theme="solid" type="primary">
                Primary
            </Button>
            <Select
                style={{ width: '200px' }}
                value="b"
                optionList={[
                    { value: 'a', label: 'OptA' },
                    { value: 'b', label: 'OptB' },
                ]}
            />
            <Tooltip content="TipClosed">
                <Button id="tip-trigger">Hover me</Button>
            </Tooltip>
            <Tooltip content="TipOpen" visible trigger="custom">
                <Button>Always</Button>
            </Tooltip>
            <Button id="open-modal" onClick={() => setVisible(true)}>
                Open Modal
            </Button>
            <Modal title="ModalTitle" visible={visible()} onCancel={() => setVisible(false)} onOk={() => setVisible(false)}>
                ModalBody
            </Modal>
            <Button id="toast-btn" onClick={() => Toast.info('ToastHello')}>
                Toast
            </Button>
        </main>
    );
}
