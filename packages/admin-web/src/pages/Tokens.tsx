import { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, InputNumber, message, Tag } from 'antd';
import { PlusOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/auth';
import api from '@/utils/request';
import { AccessToken } from '@/api/auth';
import dayjs from 'dayjs';

interface TokenData {
  id: string;
  token: string;
  name?: string;
  createdAt: number;
  expiresAt?: number;
  lastUsedAt?: number;
}

const Tokens = () => {
  const user = useAuthStore((state) => state.user);
  const [tokens, setTokens] = useState<TokenData[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadTokens();
  }, []);

  const loadTokens = async () => {
    setLoading(true);
    try {
      const response = await api.get('/tokens');
      setTokens(response.data);
    } catch (error) {
      message.error('加载令牌列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (values: any) => {
    try {
      const response = await api.post('/tokens', {
        name: values.name,
        expiresInDays: values.expiresInDays,
      });
      setNewToken(response.data.token);
      setIsModalOpen(false);
      form.resetFields();
      loadTokens();
    } catch (error: any) {
      message.error(error.response?.data?.message || '创建失败');
    }
  };

  const handleDelete = (tokenId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除此访问令牌吗？删除后无法恢复。',
      onOk: async () => {
        try {
          await api.delete(`/tokens/${tokenId}`);
          message.success('删除成功');
          loadTokens();
        } catch (error) {
          message.error('删除失败');
        }
      },
    });
  };

  const handleCopyToken = (token: string) => {
    navigator.clipboard.writeText(token);
    message.success('令牌已复制到剪贴板');
  };

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => text || '-',
    },
    {
      title: '令牌',
      dataIndex: 'token',
      key: 'token',
      render: (text: string) => (
        <span style={{ fontFamily: 'monospace' }}>
          {text.slice(0, 8)}...{text.slice(-4)}
        </span>
      ),
    },
    {
      title: '状态',
      key: 'status',
      render: (_: any, record: TokenData) => {
        const isExpired = record.expiresAt && record.expiresAt < Date.now();
        return (
          <Tag color={isExpired ? 'red' : 'green'}>
            {isExpired ? '已过期' : '有效'}
          </Tag>
        );
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (time: number) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '过期时间',
      dataIndex: 'expiresAt',
      key: 'expiresAt',
      render: (time: number) => (time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '永久'),
    },
    {
      title: '最后使用',
      dataIndex: 'lastUsedAt',
      key: 'lastUsedAt',
      render: (time: number) => (time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '从未'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: TokenData) => (
        <Button
          type="link"
          size="small"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleDelete(record.id)}
        >
          删除
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>
          生成新令牌
        </Button>
      </div>

      {newToken && (
        <div
          style={{
            marginBottom: 16,
            padding: 16,
            background: '#e6f7ff',
            borderRadius: 4,
            border: '1px solid #91d5ff',
          }}
        >
          <div style={{ marginBottom: 8, fontWeight: 'bold', color: '#1890ff' }}>
            ⚠️ 请务必保存以下令牌，它只会显示一次！
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <code
              style={{
                flex: 1,
                padding: 8,
                background: 'white',
                borderRadius: 4,
                wordBreak: 'break-all',
              }}
            >
              {newToken}
            </code>
            <Button icon={<CopyOutlined />} onClick={() => handleCopyToken(newToken)}>
              复制
            </Button>
          </div>
        </div>
      )}

      <Table
        columns={columns}
        dataSource={tokens}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
        }}
      />

      <Modal
        title="生成访问令牌"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="令牌名称">
            <Input placeholder="给令牌起个名字，方便识别" />
          </Form.Item>
          <Form.Item
            name="expiresInDays"
            label="有效期 (天)"
            help="留空则永不过期"
          >
            <InputNumber min={1} style={{ width: '100%' }} placeholder="如: 30, 90, 365" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                生成
              </Button>
              <Button onClick={() => setIsModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Tokens;
