import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Space } from 'antd';
import {
  PackageOutlined,
  UserOutlined,
  DownloadOutlined,
  DatabaseOutlined,
} from '@ant-design/icons';
import { dashboardApi } from '@/api/dashboard';
import dayjs from 'dayjs';

const Dashboard = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const response = await dashboardApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: '包名',
      dataIndex: 'name',
      key: 'name',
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
    },
    {
      title: '是否私有',
      dataIndex: 'isPrivate',
      key: 'isPrivate',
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
      render: (time: number) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
  ];

  const activityColumns = [
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
    },
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
      render: (text: string) => text || '-',
    },
    {
      title: '包名',
      dataIndex: 'packageName',
      key: 'packageName',
      render: (text: string) => text || '-',
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (time: number) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Row gutter={16}>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="包总数"
              value={stats?.stats?.totalPackages || 0}
              prefix={<PackageOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="用户数"
              value={stats?.stats?.totalUsers || 0}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总下载量"
              value={stats?.stats?.totalDownloads || 0}
              prefix={<DownloadOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="版本总数"
              value={stats?.stats?.totalVersions || 0}
              prefix={<DatabaseOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={14}>
          <Card title="最近更新的包" loading={loading}>
            <Table
              dataSource={stats?.recentPackages || []}
              columns={columns}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col span={10}>
          <Card title="最近活动" loading={loading}>
            <Table
              dataSource={stats?.recentActivities || []}
              columns={activityColumns}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

export default Dashboard;
