import { useEffect, useState } from 'react'
import {
  Card, Button, Space, Typography, message, Form, InputNumber, Input, Alert, Switch, Tag, Spin,
} from 'antd'
import { MobileOutlined, SaveOutlined } from '@ant-design/icons'
import { getAppVersionConfig, updateAppVersionConfig } from '../api/appVersion'
import { useAuth } from '../context/AuthContext'

const { Title, Text, Paragraph } = Typography

/**
 * App Update control — SUPER ADMIN only.
 *
 * Drives the in-app update gate without touching Google Play's finicky update priority.
 * After publishing a new build to the Play Store, bump the "Latest version" here. To make
 * the update mandatory (hard block), turn on "Force update" — this sets the minimum
 * required version to the latest, so every older install is blocked until it updates.
 */
export const AppVersionPage: React.FC = () => {
  const { auth } = useAuth()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [force, setForce] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  // Watched so the "force" helper text / disabled state updates live as the admin types.
  const latestCode = Form.useWatch('latestVersionCode', form)

  const fetchConfig = async () => {
    setLoading(true)
    try {
      const cfg = await getAppVersionConfig('android')
      const forced = cfg.minVersionCode >= cfg.latestVersionCode
      setForce(forced)
      setUpdatedAt(cfg.updatedAt)
      form.setFieldsValue({
        latestVersionCode: cfg.latestVersionCode,
        latestVersionName: cfg.latestVersionName,
        updateMessage: cfg.updateMessage ?? '',
        storeUrl: cfg.storeUrl,
      })
    } catch {
      message.error('Failed to load app version config')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchConfig() }, [])

  const handleSave = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      // "Force update" = require the latest version. Otherwise require nothing (0 = suggest only).
      const minVersionCode = force ? values.latestVersionCode : 0
      const cfg = await updateAppVersionConfig(
        {
          latestVersionCode: values.latestVersionCode,
          latestVersionName: values.latestVersionName.trim(),
          minVersionCode,
          updateMessage: values.updateMessage?.trim() || null,
          storeUrl: values.storeUrl.trim(),
        },
        'android',
      )
      setUpdatedAt(cfg.updatedAt)
      message.success('App update settings saved')
    } catch (err: any) {
      if (err?.errorFields) return
      message.error(err.response?.data?.message ?? 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (!auth?.isSuperAdmin) {
    return <Alert type="warning" showIcon message="Super admin access required" />
  }

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <Space><MobileOutlined /> App Update</Space>
        </Title>
        <Text type="secondary">Control the in-app update prompt shown to the Android app</Text>
      </div>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="How this works"
        description={
          <Paragraph style={{ margin: 0 }}>
            After you publish a new build to the Play Store, set <b>Latest version</b> to that
            build's version code and name. The app checks this on launch:
            <br />• If the installed version is older, it <b>suggests</b> updating (a dismissible prompt).
            <br />• If <b>Force update</b> is on, older versions are <b>hard-blocked</b> — the app can't be
            used until the user updates.
          </Paragraph>
        }
      />

      <Card style={{ maxWidth: 640 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><Spin /></div>
        ) : (
          <Form form={form} layout="vertical" requiredMark="optional">
            <Form.Item
              label="Latest version code"
              name="latestVersionCode"
              rules={[{ required: true, message: 'Enter the version code' }]}
              extra="The integer versionCode of the build you published (e.g. app/build.gradle.kts → versionCode)."
            >
              <InputNumber min={1} style={{ width: '100%' }} placeholder="e.g. 9" />
            </Form.Item>

            <Form.Item
              label="Latest version name"
              name="latestVersionName"
              rules={[{ required: true, message: 'Enter the version name' }]}
              extra="The human-readable version, e.g. 1.0.5."
            >
              <Input placeholder="e.g. 1.0.5" maxLength={50} />
            </Form.Item>

            <Form.Item label="Force update (hard block)">
              <Space align="center">
                <Switch checked={force} onChange={setForce} />
                <Text type={force ? 'danger' : 'secondary'}>
                  {force
                    ? `Everyone below version ${latestCode ?? '—'} must update to continue`
                    : 'Update is only suggested; users can dismiss it'}
                </Text>
              </Space>
            </Form.Item>

            <Form.Item
              label="Update message (optional)"
              name="updateMessage"
              extra="Shown in the update dialog. Leave blank for the app's default text."
            >
              <Input.TextArea rows={2} maxLength={1000} placeholder="e.g. We've fixed some bugs and added new features." />
            </Form.Item>

            <Form.Item
              label="Play Store URL"
              name="storeUrl"
              rules={[{ required: true, message: 'Enter the store URL' }]}
            >
              <Input placeholder="https://play.google.com/store/apps/details?id=..." />
            </Form.Item>

            <Space>
              <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
                Save
              </Button>
              {force
                ? <Tag color="red">Forced update ON</Tag>
                : <Tag color="blue">Suggest only</Tag>}
              {updatedAt && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Last updated {new Date(updatedAt).toLocaleString()}
                </Text>
              )}
            </Space>
          </Form>
        )}
      </Card>
    </>
  )
}
