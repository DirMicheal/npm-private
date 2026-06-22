import { useState, useEffect } from 'react';
import { Table, Input, Select, Form, Space, Card, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import api from '@/utils/request';
import dayjs from 'dayjs';

interface AuditLog {
  id: string;
  userId?: string;
  username?: string;
  action: string;
  packageName?: string;
  version?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: string;
  createdAt: number;
}

const AuditLogs = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [form] = Form.useForm();

  useEffect(() => {
    loadLogs();
  }, [page, pageSize]);

  const loadLogs = async (filters: any = {}) => {
    setLoading(true);
    try {
      const response = await api.get('/audit-logs', {
        params: {
          page,
          pageSize,
          ...filters,
        },
      });
      setLogs(response.data.logs);
      setTotal(response.data.total);
    } catch (error) {
      console.error('加载审计日志失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (values: any) => {
    setPage(1);
    loadLogs(values);
  };

  const getActionColor = (action: string) => {
    if (action.includes('login')) return 'green';
    if (action.includes('create')) return 'blue';
    if (action.includes('update')) return 'orange';
    if (action.includes('delete') || action.includes('remove')) return 'red';
    return 'default';
  };

  const columns = [
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      width: 150,
      render: (action: string) => <Tag color={getActionColor(action)}>{action}</Tag>,
    },
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
      width: 120,
      render: (text: string) => text || '-',
    },
    {
      title: '包名',
      dataIndex: 'packageName',
      key: 'packageName',
      render: (text: string) => text || '-',
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: 100,
      render: (text: string) => text || '-',
    },
    {
      title: 'IP地址',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      width: 130,
      render: (text: string) => text || '-',
    },
    {
      title: '详情',
      dataIndex: 'details',
      key: 'details',
      ellipsis: true,
      render: (text: string) => {
        if (!text) return '-';
        try {
          const parsed = JSON.parse(text);
          return JSON.stringify(parsed);
        } catch {
          return text;
        }
      },
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (time: number) => dayjs(time).format('YYYY-MM-DD HH:mm:ss'),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <Form
          form={form}
          layout="inline"
          onFinish={handleSearch}
          style={{ marginBottom: 16 }}
        >
          <Form.Item name="action" label="操作类型">
            <Select
              allowClear
              placeholder="请选择"
              style={{ width: 150 }}
              options={[
                { value: 'login', label: '登录' },
                { value: 'user_created', label: '用户创建' },
                { value: 'user_updated', label: '用户更新' },
                { value: 'user_deleted', label: '用户删除' },
                { value: 'package_created', label: '包创建' },
                { value: 'package_deleted', label: '包删除' },
                { value: 'package_updated', label: '包更新' },
                { value: 'token_created', label: '令牌创建' },
                { value: 'token_deleted', label: '令牌删除' },
              ]}
            />
          </Form.Item>
          <Form.Item name="username" label="用户名">
            <Input placeholder="请输入用户名" style={{ width: 150 }} />
          </Form.Item>
          <Form.Item name="packageName" label="包名">
            <Input placeholder="请输入包名" style={{ width: 150 }} />
          </Form.Item>
          <Form.Item>
            <Space>
              <button type="submit" className="ant-btn ant-btn-primary">
                <SearchOutlined /> 搜索
              </button>
              <button
                type="button"
                className="ant-btn"
                onClick={() => {
                  form.resetFields();
                  loadLogs();
                }}
              >
                重置
              </button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Table
        columns={columns}
        dataSource={logs}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total) => `共 ${total} 条`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />
    </Space>
  );
};

export default AuditLogs;
