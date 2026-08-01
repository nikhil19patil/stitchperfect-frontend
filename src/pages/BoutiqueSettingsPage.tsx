import { useEffect, useState } from 'react'
import { Card, Button, Typography, Space, Upload, message, Popconfirm, Spin, Alert } from 'antd'
import { UploadOutlined, DeleteOutlined, ShopOutlined } from '@ant-design/icons'
import type { UploadProps } from 'antd'
import { getCurrentBoutique, uploadBoutiqueLogo, removeBoutiqueLogo } from '../api/boutiques'
import { useAuth } from '../context/AuthContext'
import type { Boutique } from '../types'

const { Title, Text } = Typography

const MAX_BYTES = 2 * 1024 * 1024
const ACCEPTED = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']

/**
 * Branding for the boutique you are currently in. The logo replaces the default one
 * wherever it is shown. Re-uploading overwrites the same stored image, so a boutique
 * never accumulates unused files.
 */
export const BoutiqueSettingsPage: React.FC = () => {
  const { auth } = useAuth()
  const [boutique, setBoutique] = useState<Boutique | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setBoutique(await getCurrentBoutique())
    } catch {
      message.error('Failed to load boutique settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [auth?.boutiqueUid])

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
      const updated = await uploadBoutiqueLogo(file as File)
      setBoutique(updated)
      message.success('Logo updated')
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to upload logo')
    } finally {
      setBusy(false)
    }
    return Upload.LIST_IGNORE // we handle the upload ourselves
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

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Boutique Settings</Title>
        <Text type="secondary">{boutique?.name ?? auth?.boutiqueName}</Text>
      </div>

      <Card title="Logo" style={{ maxWidth: 560 }}>
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          Shown in place of the default logo for this boutique. Uploading a new one
          replaces the current image, so nothing unused is left behind.
        </Text>

        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <div
            style={{
              width: 180,
              height: 180,
              border: '1px dashed #d9d9d9',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#fafafa',
              overflow: 'hidden',
            }}
          >
            {boutique?.logoUrl ? (
              <img
                src={boutique.logoUrl}
                alt={`${boutique.name} logo`}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            ) : (
              // Exactly what clients render without a logo: the boutique's name.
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
    </>
  )
}
