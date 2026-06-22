import { useState, useEffect } from 'react';
import { Card, Descriptions, Tag, Table, Tabs, Button, Space, Modal, Form, Input, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { packagesApi, PackageVersion } from '@/api/packages';
import { useAuthStore } from '@/store/auth';
import dayjs from 'dayjs';

const { TabPane } = Tabs;

const PackageDetail = () => {
  const { name } = useParams<{ name: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [pkg, setPkg] = useState<any>(null);
  const [versions, setVersions] = useState<PackageVersion[]>([]);
  const [tags, setTags] = useState<Record<string, string>>({});
  const [maintainers, setMaintainers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [maintainerModalVisible, setMaintainerModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [maintainerForm] = Form.useForm();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (name) {
      loadPackage();
    }
  }, [name]);

  const loadPackage = async () => {
    if (!name) return;
    setLoading(true);
    try {
      const [pkgRes, versionsRes, tagsRes, maintainersRes] = await Promise.all([
        packagesApi.get(name),
        packagesApi.getVersions(name),
        packagesApi.getTags(name),
        packagesApi.getMaintainers(name),
      ]);
      setPkg(pkgRes.data);
      setVersions(versionsRes.data);
      setTags(tagsRes.data);
      setMaintainers(maintainersRes.data);
    } catch (error) {
      message.error('加载包信息失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTag = async (values: any) => {
    try {
      await packagesApi.setTag(name!, values.tag, values.version);
      message.success('标签设置成功');
      setTagModalVisible(false);
      form.resetFields();
      loadPackage();
    } catch (error: any) {
      message.error(error.response?.data?.message || '设置失败');
    }
  };

  const handleDeleteTag = (tag: string) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除标签 "${tag}" 吗？`,
      onOk: async () => {
        try {
          await packagesApi.deleteTag(name!, tag);
          message.success('删除成功');
          loadPackage();
        } catch (error) {
          message.error('删除失败');
        }
      },
    });
  };

  const handleAddMaintainer = async (values: any) => {
    try {
      await packagesApi.addMaintainer(name!, values.username, values.role);
      message.success('添加成功');
      setMaintainerModalVisible(false);
      maintainerForm.resetFields();
      loadPackage();
    } catch (error: any) {
      message.error(error.response?.data?.message || '添加失败');
    }
  };

  const handleRemoveMaintainer = (username: string) => {
    Modal.confirm({
      title: '确认移除',
      content: `确定要移除维护者 "${username}" 吗？`,
      onOk: async () => {
        try {
          await packagesApi.removeMaintainer(name!, username);
          message.success('移除成功');
          loadPackage();
        } catch (error) {
          message.error('移除失败');
        }
      },
    });
  };

  const versionColumns = [
    {
      title: '版本号',
      dataIndex: 'version',
      key: 'version',
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      render: (size: number) => `${(size / 1024).toFixed(2)} KB`,
    },
    {
      title: '发布时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (time: number) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
  ];

  const maintainerColumns = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      render: (text: string) => text || '-',
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => <Tag color="blue">{role}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) =>
        isAdmin ? (
          <Button
            type="link"
            size="small"
            danger
            onClick={() => handleRemoveMaintainer(record.username)}
          >
            移除
          </Button>
        ) : null,
    },
  ];

  if (!pkg && loading) {
    return <div>加载中...</div>;
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/packages')}
          style={{ marginBottom: 16 }}
        >
          返回列表
        </Button>
        <Descriptions title={pkg?.name} bordered column={2}>
          <Descriptions.Item label="描述">{pkg?.description || '-'}</Descriptions.Item>
          <Descriptions.Item label="最新版本">{pkg?.latestVersion || '-'}</Descriptions.Item>
          <Descriptions.Item label="下载量">{pkg?.downloads}</Descriptions.Item>
          <Descriptions.Item label="类型">
            <Tag color={pkg?.isPrivate ? 'blue' : 'green'}>
              {pkg?.isPrivate ? '私有' : '公开'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {dayjs(pkg?.createdAt).format('YYYY-MM-DD HH:mm')}
          </Descriptions.Item>
          <Descriptions.Item label="更新时间">
            {dayjs(pkg?.updatedAt).format('YYYY-MM-DD HH:mm')}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card>
        <Tabs defaultActiveKey="versions">
          <TabPane tab="版本列表" key="versions">
            <Table
              columns={versionColumns}
              dataSource={versions}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </TabPane>
          <TabPane tab="标签" key="tags">
            <div style={{ marginBottom: 16 }}>
              {isAdmin && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => setTagModalVisible(true)}
                >
                  添加标签
                </Button>
              )}
            </div>
            <Table
              dataSource={Object.entries(tags).map(([tag, version]) => ({ tag, version }))}
              rowKey="tag"
              columns={[
                { title: '标签', dataIndex: 'tag', key: 'tag' },
                { title: '版本', dataIndex: 'version', key: 'version' },
                {
                  title: '操作',
                  key: 'action',
                  render: (_: any, record: any) =>
                    isAdmin ? (
                      <Button
                        type="link"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => handleDeleteTag(record.tag)}
                      >
                        删除
                      </Button>
                    ) : null,
                },
              ]}
              pagination={false}
              size="small"
            />
          </TabPane>
          <TabPane tab="维护者" key="maintainers">
            <div style={{ marginBottom: 16 }}>
              {isAdmin && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => setMaintainerModalVisible(true)}
                >
                  添加维护者
                </Button>
              )}
            </div>
            <Table
              columns={maintainerColumns}
              dataSource={maintainers}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </TabPane>
        </Tabs>
      </Card>

      <Modal
        title="添加标签"
        open={tagModalVisible}
        onCancel={() => setTagModalVisible(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleAddTag}>
          <Form.Item
            name="tag"
            label="标签名"
            rules={[{ required: true, message: '请输入标签名' }]}
          >
            <Input placeholder="如: latest, beta, alpha" />
          </Form.Item>
          <Form.Item
            name="version"
            label="版本号"
            rules={[{ required: true, message: '请输入版本号' }]}
          >
            <Input placeholder="如: 1.0.0" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                确定
              </Button>
              <Button onClick={() => setTagModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="添加维护者"
        open={maintainerModalVisible}
        onCancel={() => setMaintainerModalVisible(false)}
        footer={null}
      >
        <Form form={maintainerForm} layout="vertical" onFinish={handleAddMaintainer}>
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item name="role" label="角色" initialValue="maintainer">
            <Input placeholder="maintainer" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                确定
              </Button>
              <Button onClick={() => setMaintainerModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
};

export default PackageDetail;
