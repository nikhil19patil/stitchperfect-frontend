import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Button, Card, Input, Select, Switch, InputNumber, Typography,
  Spin, App, Divider, Row, Col, Space, DatePicker, Modal, List, Tag, Upload, Image, Popconfirm,
} from 'antd';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { ArrowLeftOutlined, PlusOutlined, DeleteOutlined, HistoryOutlined, UploadOutlined } from '@ant-design/icons';
import {
  getOrderTypes,
  getOrderDetails,
  getCustomers,
  createOrder,
  createOrderItemWithMeasurement,
  updateOrderItemWithMeasurement,
  getPreviousMeasurements,
} from '../api/orders';
import type { OrderType, OrderItem, SleeveMeasurement, Customer, PreviousMeasurement, OrderImage } from '../api/orders';
import { uploadImageFile, attachOrderImages, deleteOrderImage } from '../api/images';
import type { AttachImage } from '../api/images';
import { compressImage } from '../utils/imageCompression';
import { can } from '../permissions';
import { mergeOrder, FIELD_TO_API_KEY, API_KEY_TO_FIELD, SLEEVE_TYPES } from '../measurementMappings';
import { useMeasurementOrderMap } from '../api/measurementSettings';
import { colors } from '../theme';
import OrderTypeGrid from '../components/OrderTypeGrid';

// Accept anything the picker reports as an image, plus HEIC/HEIF from iOS cameras
// (which may arrive with an empty type) — they're converted to JPEG before upload.
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // pre-compression cap (camera photos can be large)
function isAcceptedImage(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  if (file.type === '') return /\.(jpe?g|png|gif|webp|heic|heif)$/i.test(file.name);
  return false;
}

// Image type options mirrored from the Android app (value -> label)
const IMAGE_TYPE_OPTIONS = [
  { value: 'pre_order', label: 'Pre Order' },
  { value: 'design', label: 'Design' },
  { value: 'post_order', label: 'Post Order' },
  { value: 'front', label: 'Front' },
  { value: 'back', label: 'Back' },
  { value: 'side', label: 'Side' },
  { value: 'sleeve_design', label: 'Sleeve Design' },
];

interface PendingImage {
  file: File;
  type: string;
  url: string; // object URL for preview
}

const imageTypeLabel = (value: string) =>
  IMAGE_TYPE_OPTIONS.find((o) => o.value === value)?.label ?? value;

const { Title, Text } = Typography;

interface SleeveRow {
  sleeveLength: string;
  sleeveRound: string;
}

function toNumber(val: string | undefined): number | undefined {
  if (!val || val.trim() === '') return undefined;
  const n = parseFloat(val);
  return isNaN(n) ? undefined : n;
}

interface Props {
  mode: 'add' | 'edit' | 'create';
}

export default function MeasurementFormPage({ mode }: Props) {
  const { orderUid, orderItemUid } = useParams<{ orderUid: string; orderItemUid: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const [orderTypes, setOrderTypes] = useState<OrderType[]>([]);
  const [selectedType, setSelectedType] = useState<OrderType | null>(null);
  const [measurements, setMeasurements] = useState<Record<string, string>>({});
  const [sleeves, setSleeves] = useState<SleeveRow[]>([]);
  const [hasSleeve, setHasSleeve] = useState(false);
  const [nickname, setNickname] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Create-order-only state
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerUid, setSelectedCustomerUid] = useState<string | undefined>();
  // No default due date — orders start without one; staff set it when there's a committed date.
  const [dueDate, setDueDate] = useState<Dayjs | null>(null);
  const [estimatedCost, setEstimatedCost] = useState<number | null>(null);

  // Previous-measurements prefill
  const [orderUserUid, setOrderUserUid] = useState<string | undefined>(); // user of existing order (add mode)
  const [prevMeasurements, setPrevMeasurements] = useState<PreviousMeasurement[]>([]);
  const [showPrefill, setShowPrefill] = useState(false);

  // Images
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [existingImages, setExistingImages] = useState<OrderImage[]>([]);
  const [imageType, setImageType] = useState('design');

  const measurementOrderMap = useMeasurementOrderMap();
  const showSleeves = selectedType ? SLEEVE_TYPES.has(selectedType.name) : false;
  const fields = selectedType
    ? mergeOrder(selectedType.name, measurementOrderMap[selectedType.uid] ?? [])
    : [];

  const prefillFromItem = useCallback((item: OrderItem, types: OrderType[]) => {
    const type = types.find((t) => t.uid === item.orderType?.uid);
    if (type) setSelectedType(type);
    setNickname(item.nickname ?? '');
    setComment(item.comment ?? '');
    setHasSleeve(item.measurement?.hasSleeve === true);

    if (item.measurement) {
      const m: Record<string, string> = {};
      Object.entries(FIELD_TO_API_KEY).forEach(([snakeKey, apiKey]) => {
        const val = (item.measurement as Record<string, unknown>)[apiKey];
        if (val !== null && val !== undefined && val !== '') {
          m[snakeKey] = String(val);
        }
      });
      setMeasurements(m);
    }

    if (item.sleeves?.length) {
      setSleeves(item.sleeves.map((s: SleeveMeasurement) => ({
        sleeveLength: String(s.sleeveLength),
        sleeveRound: String(s.sleeveRound),
      })));
      setHasSleeve(true);
    }

    setExistingImages(item.images ?? []);
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const types = await getOrderTypes();
        setOrderTypes(types);

        if (mode === 'create') {
          setCustomers(await getCustomers());
        }

        if (mode === 'add' && orderUid) {
          const order = await getOrderDetails(orderUid);
          setOrderUserUid(order.userUid);
        }

        if (mode === 'edit' && orderUid && orderItemUid) {
          const order = await getOrderDetails(orderUid);
          const item = order.orderItems.find((i) => i.uid === orderItemUid);
          if (item) prefillFromItem(item, types);
        }
      } catch {
        message.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [mode, orderUid, orderItemUid, prefillFromItem, message]);

  const handleMeasurementChange = (fieldKey: string, val: string) => {
    setMeasurements((prev) => ({ ...prev, [fieldKey]: val }));
  };

  const addPendingImage = (file: File): boolean => {
    if (!isAcceptedImage(file)) {
      message.error('Please choose an image file');
      return false;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      message.error('Image is too large');
      return false;
    }
    if (!imageType.trim()) {
      message.error('Enter an image type/label first');
      return false;
    }
    const type = imageType.trim();
    // Compress/convert to JPEG immediately. This makes camera captures (HEIC on iOS,
    // which <img> can't render) display a proper preview, and ensures the file we
    // upload is a backend-accepted JPEG.
    (async () => {
      let prepared = file;
      try {
        prepared = await compressImage(file);
      } catch {
        prepared = file;
      }
      setPendingImages((prev) => [...prev, { file: prepared, type, url: URL.createObjectURL(prepared) }]);
    })();
    return false; // prevent AntD auto-upload
  };

  const removePendingImage = (i: number) =>
    setPendingImages((prev) => {
      URL.revokeObjectURL(prev[i].url);
      return prev.filter((_, idx) => idx !== i);
    });

  const [deletingImageUid, setDeletingImageUid] = useState<string | null>(null);
  const deleteExistingImage = async (uid: string) => {
    setDeletingImageUid(uid);
    try {
      await deleteOrderImage(uid);
      setExistingImages((prev) => prev.filter((img) => img.uid !== uid));
      message.success('Image deleted');
    } catch {
      message.error('Failed to delete image');
    } finally {
      setDeletingImageUid(null);
    }
  };

  // Upload all collected images and attach them to the given order item.
  // Files are already compressed/converted to JPEG at add-time.
  const uploadPendingImages = async (orderUidForImages: string, targetOrderItemUid: string) => {
    if (pendingImages.length === 0) return;
    const attachments: AttachImage[] = [];
    for (const img of pendingImages) {
      const imageUrl = await uploadImageFile(img.file);
      attachments.push({ imageType: img.type, imageUrl });
    }
    await attachOrderImages(orderUidForImages, targetOrderItemUid, attachments);
  };

  // Effective customer whose previous measurements we can offer (create or add mode)
  const effectiveUserUid = mode === 'create' ? selectedCustomerUid : orderUserUid;

  // Fetch previous measurements when a customer + order type are both known
  useEffect(() => {
    if (mode === 'edit') return;
    if (!effectiveUserUid || !selectedType) {
      setPrevMeasurements([]);
      return;
    }
    let cancelled = false;
    getPreviousMeasurements(effectiveUserUid, selectedType.uid)
      .then((list) => !cancelled && setPrevMeasurements(list))
      .catch(() => !cancelled && setPrevMeasurements([]));
    return () => { cancelled = true; };
  }, [mode, effectiveUserUid, selectedType]);

  const applyPreviousMeasurement = (pm: PreviousMeasurement) => {
    const m: Record<string, string> = {};
    Object.entries(API_KEY_TO_FIELD).forEach(([apiKey, snakeKey]) => {
      const val = pm[apiKey];
      if (val !== null && val !== undefined && typeof val === 'number') {
        m[snakeKey] = String(val);
      }
    });
    setMeasurements(m);
    if (pm.sleeves && pm.sleeves.length > 0) {
      setSleeves(pm.sleeves.map((s) => ({ sleeveLength: String(s.sleeveLength), sleeveRound: String(s.sleeveRound) })));
      setHasSleeve(true);
    } else {
      setSleeves([]);
      setHasSleeve(pm.hasSleeve === true);
    }
    setShowPrefill(false);
    message.success('Measurements prefilled from previous order');
  };

  const MAX_SLEEVES = 6;
  const addSleeveRow = () =>
    setSleeves((prev) => (prev.length >= MAX_SLEEVES ? prev : [...prev, { sleeveLength: '', sleeveRound: '' }]));
  const removeSleeveRow = (i: number) => setSleeves((prev) => prev.filter((_, idx) => idx !== i));
  const updateSleeve = (i: number, key: 'sleeveLength' | 'sleeveRound', val: string) => {
    setSleeves((prev) => prev.map((row, idx) => (idx === i ? { ...row, [key]: val } : row)));
  };

  const handleSubmit = async () => {
    if (mode === 'create' && !selectedCustomerUid) { message.error('Select a customer'); return; }
    if (!selectedType) { message.error('Select an order type'); return; }
    if (mode !== 'create' && !orderUid) return;

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        orderTypeUid: selectedType.uid,
        comment,
        nickname,
        hasSleeve: hasSleeve && showSleeves,
      };

      fields.forEach(([snakeKey]) => {
        const apiKey = FIELD_TO_API_KEY[snakeKey];
        const val = toNumber(measurements[snakeKey]);
        if (apiKey && val !== undefined) payload[apiKey] = val;
      });

      if (hasSleeve && showSleeves && sleeves.length > 0) {
        payload.sleeves = sleeves
          .filter((s) => s.sleeveLength || s.sleeveRound)
          .map((s) => ({
            sleeveLength: toNumber(s.sleeveLength) ?? 0,
            sleeveRound: toNumber(s.sleeveRound) ?? 0,
          }));
      }

      if (mode === 'create') {
        const createPayload = {
          ...payload,
          userUid: selectedCustomerUid!,
          dueDate: dueDate ? dueDate.format('YYYY-MM-DDTHH:mm:ss') : null,
          estimatedCost: estimatedCost ?? 0,
        };
        const result = await createOrder(createPayload as never);
        if (result.orderItemUid) await uploadPendingImages(result.orderUid, result.orderItemUid);
        message.success('Order created successfully');
        navigate('/orders');
      } else if (mode === 'add') {
        const result = await createOrderItemWithMeasurement({ ...payload, orderUid } as never);
        if (result.orderItemUid) await uploadPendingImages(orderUid!, result.orderItemUid);
        message.success('Item added successfully');
        navigate(`/orders/${orderUid}`);
      } else {
        await updateOrderItemWithMeasurement(orderItemUid!, { ...payload, orderUid } as never);
        await uploadPendingImages(orderUid!, orderItemUid!);
        message.success('Item updated successfully');
        navigate(`/orders/${orderUid}`);
      }
    } catch {
      message.error('Failed to save. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;

  const fieldLabel = (text: string) => (
    <div style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>{text}</div>
  );

  const backTarget = mode === 'create' ? '/orders' : `/orders/${orderUid}`;
  const title = mode === 'create' ? 'Create Order' : mode === 'add' ? 'Add Order Item' : 'Edit Measurements';

  return (
    <div style={{ padding: '0 16px', maxWidth: 700, margin: '0 auto', paddingBottom: 80 }}>
      <Button icon={<ArrowLeftOutlined />} type="text" onClick={() => navigate(backTarget)} style={{ marginBottom: 12, paddingLeft: 0 }}>
        Back
      </Button>

      <Title level={4} style={{ marginBottom: 20, color: colors.textPrimary }}>
        {title}
      </Title>

      {mode === 'create' && (
        <Card style={{ marginBottom: 16, borderRadius: 12 }}>
          <Row gutter={[12, 12]}>
            <Col xs={24} sm={12}>
              {fieldLabel('Customer')}
              <Select
                size="large"
                showSearch
                placeholder="Select a customer"
                value={selectedCustomerUid}
                onChange={(uid) => setSelectedCustomerUid(uid)}
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
                options={customers.map((c) => ({ label: `${c.name} (${c.mobile})`, value: c.uid }))}
                style={{ width: '100%' }}
              />
            </Col>
            <Col xs={12} sm={6}>
              {fieldLabel('Due Date')}
              <DatePicker
                value={dueDate}
                onChange={(d) => setDueDate(d)}
                allowClear
                placeholder="No due date"
                format="DD MMM YYYY"
                style={{ width: '100%' }}
              />
            </Col>
            <Col xs={12} sm={6}>
              {fieldLabel('Est. Cost (₹)')}
              <InputNumber
                value={estimatedCost ?? undefined}
                onChange={(v) => setEstimatedCost(v)}
                min={0}
                placeholder="0"
                style={{ width: '100%' }}
              />
            </Col>
          </Row>
        </Card>
      )}

      <Card style={{ marginBottom: 16, borderRadius: 12 }}>
        {fieldLabel('Order Type')}
        <OrderTypeGrid
          orderTypes={orderTypes}
          selectedUid={selectedType?.uid}
          onSelect={(type) => {
            if (type.uid === selectedType?.uid) return;
            setSelectedType(type);
            setMeasurements({});
            setSleeves([]);
            setHasSleeve(false);
          }}
        />
      </Card>

      <Card style={{ marginBottom: 16, borderRadius: 12 }}>
        <Row gutter={12}>
          <Col span={12}>
            {fieldLabel('Nickname')}
            <Input placeholder="e.g. Wedding blouse" value={nickname} onChange={(e) => setNickname(e.target.value)} />
          </Col>
          <Col span={12}>
            {fieldLabel('Comment')}
            <Input placeholder="Any note" value={comment} onChange={(e) => setComment(e.target.value)} />
          </Col>
        </Row>
      </Card>

      {selectedType && fields.length > 0 && (
        <Card
          title={<Text strong>Measurements (inches)</Text>}
          extra={
            prevMeasurements.length > 0 ? (
              <Button size="small" icon={<HistoryOutlined />} onClick={() => setShowPrefill(true)}>
                Use previous
              </Button>
            ) : null
          }
          style={{ marginBottom: 16, borderRadius: 12 }}
        >
          {/* Always 2 per row (pairs), matching the mobile layout on any screen */}
          <Row gutter={[12, 12]}>
            {fields.map(([fieldKey, label]) => (
              <Col key={fieldKey} span={12}>
                {fieldLabel(label)}
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder={'"'}
                  min={0}
                  step={0.5}
                  value={measurements[fieldKey] !== undefined ? parseFloat(measurements[fieldKey]) || undefined : undefined}
                  onChange={(val) => handleMeasurementChange(fieldKey, val !== null && val !== undefined ? String(val) : '')}
                />
              </Col>
            ))}
          </Row>
        </Card>
      )}

      {selectedType && showSleeves && (
        <Card
          title={
            <Space>
              <Text strong>Sleeve Measurements</Text>
              <Switch size="small" checked={hasSleeve} onChange={(v) => { setHasSleeve(v); if (!v) setSleeves([]); }} />
            </Space>
          }
          style={{ marginBottom: 16, borderRadius: 12 }}
        >
          {hasSleeve && (
            <>
              {sleeves.length > 0 && (
                <div style={{ overflowX: 'auto', marginBottom: 12 }}>
                  <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 10 }}>
                    {/* Column headers: sleeve number + remove */}
                    <div style={{ display: 'flex', gap: 8 }}>
                      {sleeves.map((_, i) => (
                        <div key={i} style={{ width: SLEEVE_COL_W, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>Sleeve {i + 1}</Text>
                          <Button danger size="small" type="text" icon={<DeleteOutlined />} onClick={() => removeSleeveRow(i)} />
                        </div>
                      ))}
                    </div>

                    {/* Sleeve Length row (on top) */}
                    <div>
                      <div style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>Sleeve Length (inches)</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {sleeves.map((row, i) => (
                          <InputNumber
                            key={i}
                            style={{ width: SLEEVE_COL_W }}
                            placeholder='"'
                            min={0}
                            step={0.5}
                            value={row.sleeveLength !== '' ? parseFloat(row.sleeveLength) || undefined : undefined}
                            onChange={(v) => updateSleeve(i, 'sleeveLength', v !== null ? String(v) : '')}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Sleeve Round row (below) */}
                    <div>
                      <div style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>Sleeve Round (inches)</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {sleeves.map((row, i) => (
                          <InputNumber
                            key={i}
                            style={{ width: SLEEVE_COL_W }}
                            placeholder='"'
                            min={0}
                            step={0.5}
                            value={row.sleeveRound !== '' ? parseFloat(row.sleeveRound) || undefined : undefined}
                            onChange={(v) => updateSleeve(i, 'sleeveRound', v !== null ? String(v) : '')}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <Button
                icon={<PlusOutlined />}
                onClick={addSleeveRow}
                size="small"
                disabled={sleeves.length >= MAX_SLEEVES}
              >
                Add Sleeve
              </Button>
              {sleeves.length >= MAX_SLEEVES && (
                <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>
                  Maximum 6 measurements
                </Text>
              )}
            </>
          )}
        </Card>
      )}

      {selectedType && (
        <Card title={<Text strong>Images</Text>} style={{ marginBottom: 16, borderRadius: 12 }}>
          <Space style={{ width: '100%', marginBottom: 12 }} wrap>
            <Select
              value={imageType}
              onChange={(v) => setImageType(v)}
              options={IMAGE_TYPE_OPTIONS}
              style={{ width: 180 }}
              placeholder="Image type"
            />
            <Upload accept="image/*" showUploadList={false} multiple beforeUpload={(file) => addPendingImage(file as File)}>
              <Button type="primary" icon={<UploadOutlined />}>Add Image</Button>
            </Upload>
          </Space>

          {existingImages.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>Existing</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Image.PreviewGroup>
                  {existingImages.map((img) => (
                    <div key={img.uid} style={{ position: 'relative' }}>
                      <Image src={img.imageUrl} width={80} height={80} style={{ objectFit: 'cover', borderRadius: 8 }} />
                      {can('orders', 'delete') && (
                        <Popconfirm
                          title="Delete this image?"
                          okText="Delete"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => deleteExistingImage(img.uid)}
                        >
                          <Button
                            size="small"
                            danger
                            shape="circle"
                            icon={<DeleteOutlined />}
                            loading={deletingImageUid === img.uid}
                            style={{ position: 'absolute', top: 2, right: 2, zIndex: 1 }}
                          />
                        </Popconfirm>
                      )}
                    </div>
                  ))}
                </Image.PreviewGroup>
              </div>
            </div>
          )}

          {pendingImages.length > 0 ? (
            <div>
              <div style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>To be uploaded</div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {pendingImages.map((img, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <img src={img.url} alt={img.type} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
                    <Button
                      size="small"
                      danger
                      shape="circle"
                      icon={<DeleteOutlined />}
                      style={{ position: 'absolute', top: 2, right: 2 }}
                      onClick={() => removePendingImage(i)}
                    />
                    <div style={{ fontSize: 11, color: '#888', textAlign: 'center', marginTop: 2 }}>{imageTypeLabel(img.type)}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            existingImages.length === 0 && <Text type="secondary">No images added.</Text>
          )}
        </Card>
      )}

      <Divider />

      <Button
        type="primary"
        size="large"
        block
        loading={submitting}
        onClick={handleSubmit}
        disabled={!selectedType || (mode === 'create' && !selectedCustomerUid)}
      >
        {mode === 'create' ? 'Create Order' : mode === 'add' ? 'Save Item' : 'Update Item'}
      </Button>

      <Modal
        title="Previous Measurements"
        open={showPrefill}
        onCancel={() => setShowPrefill(false)}
        footer={null}
      >
        <List
          dataSource={prevMeasurements}
          renderItem={(pm) => (
            <List.Item
              actions={[
                <Button key="use" type="link" onClick={() => applyPreviousMeasurement(pm)}>
                  Use
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={pm.nickname || 'Measurement'}
                description={
                  <Space size={8}>
                    <Tag>{dayjs(pm.createdAt).format('DD MMM YYYY')}</Tag>
                    {pm.hasSleeve && <Tag color="blue">Sleeves</Tag>}
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Modal>
    </div>
  );
}

const SLEEVE_COL_W = 90;
