import { useEffect, useState } from 'react'
import { Modal, Form, Input, Typography, message } from 'antd'
import { updateOwnProfile } from '../api/users'
import { useAuth } from '../context/AuthContext'

const { Text } = Typography

/**
 * Accounts are always created by a boutique, and the name a boutique types is that
 * boutique's own label — not the person's name. A new account therefore has no name
 * of its own until the person sets one here, on their first sign-in.
 */
export const SetYourNameModal: React.FC = () => {
  const { auth } = useAuth()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    if (auth && !(auth.userName ?? '').trim()) setOpen(true)
  }, [auth])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const res = await updateOwnProfile(values.name.trim())
      localStorage.setItem('userName', res?.name ?? values.name.trim())
      message.success('Thanks — welcome!')
      setOpen(false)
      window.location.reload()
    } catch (err: any) {
      if (err?.errorFields) return
      message.error(err.response?.data?.message ?? 'Could not save your name')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      title="What should we call you?"
      onOk={submit}
      confirmLoading={saving}
      okText="Save"
      closable={false}
      maskClosable={false}
      cancelButtonProps={{ style: { display: 'none' } }}
    >
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        Your account was set up by a boutique. Tell us your name — this one is yours,
        and it is what you will see when you sign in.
      </Text>
      <Form form={form} layout="vertical">
        <Form.Item
          name="name"
          label="Your name"
          rules={[{ required: true, message: 'Please enter your name' }, { min: 2, message: 'At least 2 characters' }]}
        >
          <Input placeholder="e.g. Nikhil Patil" autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  )
}
