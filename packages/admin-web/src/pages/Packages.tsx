import { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Tag, Modal, Form, message, Switch } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { packagesApi, PackageInfo } from '@/api/packages';
import { useAuthStore } from '@/store/auth';
import dayjs from 'dayjs';

const Packages = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [packages, setPackages] = useState<PackageInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<PackageInfo | null>(null);
  const [form] = Form.useForm();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    loadPackages();
  }, [page, pageSize, keyword]);

  const loadPackages = async () => {
    setLoading(true);
    try {
      const response = await packagesApi.list(page, pageSize, keyword || undefined);
      setPackages(response.data.packages);
      setTotal(response.data.total);
    } catch (error) {
      message.error('加载包列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setKeyword(value);
    setPage(1);
  };

  const handleAdd = () => {
    setEditingPkg(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (pkg: PackageInfo) => {
    setEditingPkg(pkg);
    form.setFieldsValue({
      description: pkg.description,
      isPrivate: pkg.isPrivate,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (pkg: PackageInfo) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除包 "${pkg.name}" 吗？此操作不可恢复。`,
      onOk: async () => {
        try {
          await packagesApi.remove(pkg.name);
          message.success('删除成功');
          loadPackages();
        } catch (error: any) {
          message.error(error.response?.data?.message || '删除失败');
        }
      },
    });
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingPkg) {
        await packagesApi.update(editingPkg.name, {
          description: values.description,
          isPrivate: values.isPrivate,
        });
        message.success('更新成功');
      } else {
        await packagesApi.create({
          name: values.name,
          description: values.description,
          isPrivate: values.isPrivate,
        });
        message.success('创建成功');
      }
      setIsModalOpen(false);
      loadPackages();
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const columns = [
    {
      title: '包名',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <a onClick={() => navigate(`/packages/${text}`)}>{text}</a>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: '最新版本',
      dataIndex: 'latestVersion',
      key: 'latestVersion',
      render: (text: string) => text || '-',
    },
    {
      title: '下载量',
      dataIndex: 'downloads',
      key: 'downloads',
      width: 100,
    },
    {
      title: '类型',
      dataIndex: 'isPrivate',
      key: 'isPrivate',
      width: 100,
      render: (isPrivate: boolean) => (
        <Tag color={isPrivate ? 'blue' : 'green'}>
          {isPrivate ? '私有' : '公开'}
        </Tag>
      ),
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 180,
      render: (time: number) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: any, record: PackageInfo) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/packages/${record.name}`)}
          >
            详情
          </Button>
          {isAdmin && (
            <>
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                onClick={() => handleEdit(record)}
              >
                编辑
              </Button>
              <Button
                type="link"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleDelete(record)}
              >
                删除
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Input.Search
          placeholder="搜索包名"
          allowClear
          enterButton={<SearchOutlined />}
          size="middle"
          style={{ width: 300 }}
          onSearch={handleSearch}
        />
        {isAdmin && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新建包
          </Button>
        )}
      </div>

      <Table
        columns={columns}
        dataSource={packages}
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

      <Modal
        title={editingPkg ? '编辑包' : '新建包'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          {!editingPkg && (
            <Form.Item
              name="name"
              label="包名"
              rules={[{ required: true, message: '请输入包名' }]}
            >
              <Input placeholder="请输入包名" />
            </Form.Item>
          )}
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
          <Form.Item
            name="isPrivate"
            label="是否私有"
            valuePropName="checked"
            initialValue={true}
          >
            <Switch />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                确定
              </Button>
              <Button onClick={() => setIsModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Packages;
