import { useEffect, useState } from 'react'
import {
  Card, Button, Typography, Space, Upload, message, Popconfirm, Spin, Alert,
  Input, List, Modal, Form,
} from 'antd'
import {
  UploadOutlined, DeleteOutlined, ShopOutlined, InstagramOutlined, PlusOutlined, EditOutlined,
} from '@ant-design/icons'
import type { UploadProps } from 'antd'
import {
  getCurrentBoutique, uploadBoutiqueLogo, removeBoutiqueLogo, updateInstagramHandle,
  updateContactDetails,
  getWhatsappTemplates, createWhatsappTemplate, updateWhatsappTemplate, deleteWhatsappTemplate,
} from '../api/boutiques'
import { useAuth } from '../context/AuthContext'
import { compressLogo } from '../utils/imageCompression'
import type { Boutique, WhatsappTemplate } from '../types'

const { Title, Text } = Typography

const MAX_BYTES = 2 * 1024 * 1024
const ACCEPTED = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']

/**
 * Branding for the boutique you are currently in: logo, Instagram handle, and the
 * WhatsApp message templates the app offers when messaging a customer.
 */
export const BoutiqueSettingsPage: React.FC = () => {
  const { auth } = useAuth()
  const [boutique, setBoutique] = useState<Boutique | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  // Instagram
  const [handle, setHandle] = useState('')
  const [savingHandle, setSavingHandle] = useState(false)

  // Contact details (shown on bill/receipt PDFs)
  const [address, setAddress] = useState('')
  const [contactNumber, setContactNumber] = useState('')
  const [savingContact, setSavingContact] = useState(false)

  // WhatsApp templates
  const [templates, setTemplates] = useState<WhatsappTemplate[]>([])
  const [editing, setEditing] = useState<WhatsappTemplate | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form] = Form.useForm<{ title: string; body: string }>()
  const [savingTemplate, setSavingTemplate] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [b, t] = await Promise.all([getCurrentBoutique(), getWhatsappTemplates()])
      setBoutique(b)
      setHandle(b.instagramHandle ?? '')
      setAddress(b.address ?? '')
      setContactNumber(b.contactNumber ?? '')
      setTemplates(t)
    } catch {
      message.error('Failed to load boutique settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [auth?.boutiqueUid])

  // ── Logo ──
  const beforeUpload: UploadProps['beforeUpload'] = async (file) => {
    if (!ACCEPTED.includes(file.type)) {
      message.error('Logo must be a PNG, JPEG or WebP image')
      return Upload.LIST_IGNORE
    }
    if (file.size > MAX_BYTES) {
      message.error('Logo must be 2 MB or smaller')
      return Upload.LIST_IGNORE
    }
    setBusy(true)
    try {
      // Compress before upload — same shrink logic as order images, but with a
      // transparency guard so transparent PNG/WebP logos keep their alpha.
      let prepared = file as File
      try {
        prepared = await compressLogo(file as File)
      } catch {
        prepared = file as File
      }
      const updated = await uploadBoutiqueLogo(prepared)
      setBoutique(updated)
      message.success('Logo updated')
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to upload logo')
    } finally {
      setBusy(false)
    }
    return Upload.LIST_IGNORE
  }

  const handleRemove = async () => {
    setBusy(true)
    try {
      setBoutique(await removeBoutiqueLogo())
      message.success('Logo removed — the default branding will be used')
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to remove logo')
    } finally {
      setBusy(false)
    }
  }

  // ── Instagram handle ──
  const saveHandle = async () => {
    setSavingHandle(true)
    try {
      const updated = await updateInstagramHandle(handle.trim())
      setBoutique(updated)
      setHandle(updated.instagramHandle ?? '')
      message.success(updated.instagramHandle ? 'Instagram handle saved' : 'Instagram handle cleared')
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to save Instagram handle')
    } finally {
      setSavingHandle(false)
    }
  }

  // ── Contact details (PDF header) ──
  const saveContact = async () => {
    setSavingContact(true)
    try {
      const updated = await updateContactDetails(address.trim(), contactNumber.trim())
      setBoutique(updated)
      setAddress(updated.address ?? '')
      setContactNumber(updated.contactNumber ?? '')
      message.success('Contact details saved')
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to save contact details')
    } finally {
      setSavingContact(false)
    }
  }

  // ── WhatsApp templates ──
  // The form is fed via the Modal's initialValues (below), not setFieldsValue here: with
  // destroyOnClose the form is unmounted while the modal is closed, so setting fields in
  // these handlers ran before the fields existed and the edit dialog opened blank.
  const openAdd = () => {
    setEditing(null)
    setModalOpen(true)
  }
  const openEdit = (t: WhatsappTemplate) => {
    setEditing(t)
    setModalOpen(true)
  }

  const saveTemplate = async () => {
    let values: { title: string; body: string }
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSavingTemplate(true)
    try {
      if (editing) {
        await updateWhatsappTemplate(editing.uid, values.title.trim(), values.body)
        message.success('Template updated')
      } else {
        await createWhatsappTemplate(values.title.trim(), values.body)
        message.success('Template added')
      }
      setModalOpen(false)
      setTemplates(await getWhatsappTemplates())
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to save template')
    } finally {
      setSavingTemplate(false)
    }
  }

  const removeTemplate = async (uid: string) => {
    try {
      await deleteWhatsappTemplate(uid)
      setTemplates((prev) => prev.filter((t) => t.uid !== uid))
      message.success('Template deleted')
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to delete template')
    }
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>

  const handleChanged = handle.trim() !== (boutique?.instagramHandle ?? '')
  const contactChanged =
    address.trim() !== (boutique?.address ?? '') ||
    contactNumber.trim() !== (boutique?.contactNumber ?? '')

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Boutique Settings</Title>
        <Text type="secondary">{boutique?.name ?? auth?.boutiqueName}</Text>
      </div>

      <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 560 }}>
        <Card title="Logo">
          <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
            Shown in place of the default logo for this boutique. Uploading a new one
            replaces the current image, so nothing unused is left behind.
          </Text>

          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <div
              style={{
                width: 180, height: 180, border: '1px dashed #d9d9d9', borderRadius: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: '#fafafa', overflow: 'hidden',
              }}
            >
              {boutique?.logoUrl ? (
                <img
                  src={boutique.logoUrl}
                  alt={`${boutique.name} logo`}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              ) : (
                <Space direction="vertical" align="center" style={{ padding: 12 }}>
                  <ShopOutlined style={{ fontSize: 26, color: '#bbb' }} />
                  <Text strong style={{ textAlign: 'center', fontSize: 15 }}>
                    {boutique?.name ?? auth?.boutiqueName}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 11, textAlign: 'center' }}>
                    No logo — this name is shown instead
                  </Text>
                </Space>
              )}
            </div>

            <Space wrap>
              <Upload beforeUpload={beforeUpload} showUploadList={false} accept={ACCEPTED.join(',')}>
                <Button type="primary" icon={<UploadOutlined />} loading={busy}>
                  {boutique?.logoUrl ? 'Replace Logo' : 'Upload Logo'}
                </Button>
              </Upload>
              {boutique?.logoUrl && (
                <Popconfirm
                  title="Remove the logo?"
                  description="This boutique will fall back to the default branding."
                  okText="Remove"
                  okType="danger"
                  onConfirm={handleRemove}
                >
                  <Button danger icon={<DeleteOutlined />} disabled={busy}>Remove</Button>
                </Popconfirm>
              )}
            </Space>

            <Alert
              type="info"
              showIcon
              message="PNG, JPEG or WebP, up to 2 MB. A square image on a transparent or white background works best."
            />
          </Space>
        </Card>

        <Card title="Instagram">
          <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
            Printed in the footer of every bill and receipt. Leave empty to omit it entirely.
          </Text>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              addonBefore={<InstagramOutlined />}
              prefix="@"
              placeholder="yourboutique"
              value={handle}
              onChange={(e) => setHandle(e.target.value.replace(/^@+/, ''))}
              onPressEnter={saveHandle}
              maxLength={100}
            />
            <Button type="primary" loading={savingHandle} disabled={!handleChanged} onClick={saveHandle}>
              Save
            </Button>
          </Space.Compact>
        </Card>

        <Card title="Contact Details">
          <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
            Printed in the header of every bill and receipt PDF for this boutique. Leave a
            field empty to omit that line.
          </Text>
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <div>
              <Text style={{ display: 'block', marginBottom: 4 }}>Address</Text>
              <Input.TextArea
                placeholder={'Shop no 7, Market road,\nArea, City, State 000000'}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                autoSize={{ minRows: 2, maxRows: 4 }}
                maxLength={500}
              />
            </div>
            <div>
              <Text style={{ display: 'block', marginBottom: 4 }}>Contact number</Text>
              <Input
                placeholder="+91 98765 43210"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                maxLength={50}
              />
            </div>
            <Button
              type="primary"
              loading={savingContact}
              disabled={!contactChanged}
              onClick={saveContact}
            >
              Save
            </Button>
          </Space>
        </Card>

        <Card
          title="WhatsApp Message Templates"
          extra={<Button icon={<PlusOutlined />} onClick={openAdd}>Add</Button>}
        >
          <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
            Offered in the app when messaging a customer. Use <Text code>{'{customer}'}</Text> for
            the customer's name and <Text code>{'{boutique}'}</Text> for this boutique's name.
            When there are none, the app hides the messaging option.
          </Text>

          {templates.length === 0 ? (
            <Alert type="info" showIcon message="No templates yet. Add one so staff can message customers from the app." />
          ) : (
            <List
              dataSource={templates}
              rowKey="uid"
              renderItem={(t) => (
                <List.Item
                  actions={[
                    <Button key="edit" type="text" icon={<EditOutlined />} onClick={() => openEdit(t)} />,
                    <Popconfirm
                      key="del"
                      title="Delete this template?"
                      okText="Delete"
                      okType="danger"
                      onConfirm={() => removeTemplate(t.uid)}
                    >
                      <Button type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>,
                  ]}
                >
                  <List.Item.Meta
                    title={t.title}
                    description={
                      <Text type="secondary" style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>
                        {t.body}
                      </Text>
                    }
                  />
                </List.Item>
              )}
            />
          )}
        </Card>
      </Space>

      <Modal
        title={editing ? 'Edit Template' : 'Add Template'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={saveTemplate}
        okText="Save"
        confirmLoading={savingTemplate}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          preserve={false}
          initialValues={{ title: editing?.title ?? '', body: editing?.body ?? '' }}
        >
          <Form.Item
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Give the template a short title' }, { max: 100 }]}
          >
            <Input placeholder="e.g. Order Ready" />
          </Form.Item>
          <Form.Item
            name="body"
            label="Message"
            rules={[{ required: true, message: 'Enter the message' }, { max: 2000 }]}
            extra="Use {customer} and {boutique} — they are replaced when the message is sent."
          >
            <Input.TextArea rows={6} placeholder="Hi {customer}, your outfit at {boutique} is ready!" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
