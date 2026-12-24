import { PlusOutlined, PushpinFilled, SearchOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Flex, Input, Segmented, Table, Tag, Typography, type TableProps } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { compactColumns, useCompactTable } from "@/components/compact-columns";
import { CategoriesSkeleton } from "@/components/skeletons";
import { usePosts } from "@/hooks/use-posts";
import { imageUrl } from "@/lib/image";
import { usePostTopics } from "@/hooks/use-post-topics";
import type { Post } from "@/lib/posts/types";
import { fold } from "@/lib/search";
import { useTitle } from "@/lib/use-title";

type Columns = TableProps<Post>["columns"];
type Filter = "all" | "published" | "draft";

// Bán hàng › Cẩm nang (docs/pages/blog.md): danh sách bài viết trên web — lọc Đã đăng / Nháp, tìm theo tiêu đề; bấm dòng để sửa
export function PostsPage() {
  useTitle("Cẩm nang");
  const navigate = useNavigate();
  const { posts, loading } = usePosts();
  const topics = usePostTopics();
  const compact = useCompactTable();
  const cards = (columns: Columns) =>
    compactColumns(
      [
        ...columns!,
        {
          key: "meta",
          render: (_: unknown, p: Post) => (
            <Flex gap={6} wrap align="center">
              <Tag color={p.published ? "success" : "default"} style={{ marginInlineEnd: 0 }}>
                {p.published ? "Đã đăng" : "Nháp"}
              </Tag>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {topics.byId.get(p.topic)?.name ?? p.topic} · {dayjs(p.updatedAt).format("DD/MM/YYYY")}
              </Typography.Text>
            </Flex>
          ),
        },
      ],
      "title",
      ["meta"],
      ["cover"],
    );
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const count = (f: Filter) => posts.filter((p) => f === "all" || p.published === (f === "published")).length;
  const shown = useMemo(() => {
    const q = fold(query.trim());
    return posts.filter((p) => (filter === "all" || p.published === (filter === "published")) && (!q || fold(`${p.title} ${p.slug}`).includes(q)));
  }, [posts, filter, query]);

  if (loading) return <CategoriesSkeleton />;

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="flex-end" wrap gap={16}>
        <div>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            Cẩm nang
          </Typography.Title>
          <Typography.Text type="secondary">Bài viết trên web (/cam-nang): mẹo dùng nến, chọn mùi, quà tặng — giúp khách tìm thấy shop trên Google.</Typography.Text>
        </div>
        <div className="mobile-dock">
          <Link to="/posts/new">
            <Button type="primary" icon={<PlusOutlined />}>
              Viết bài
            </Button>
          </Link>
        </div>
      </Flex>

      <Card styles={{ body: { padding: 12 } }}>
        <Flex gap={12} wrap align="center" style={{ marginBottom: 12 }}>
          <Segmented<Filter>
            block={compact}
            className="seg-tight"
            style={compact ? { width: "100%" } : undefined}
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `Tất cả (${count("all")})` },
              { value: "published", label: `Đã đăng (${count("published")})` },
              { value: "draft", label: `Nháp (${count("draft")})` },
            ]}
          />
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm bài" aria-label="Tìm bài" value={query} onChange={(e) => setQuery(e.target.value)} style={{ maxWidth: 320 }} />
        </Flex>
        <Table<Post>
          rowKey="id"
          size="middle"
          dataSource={shown}
          pagination={shown.length > 20 ? { pageSize: 20, showSizeChanger: false } : false}
          // Điện thoại: mỗi bài một thẻ gọn (ảnh + tiêu đề, chủ đề, trạng thái, ngày) — không vuốt ngang
          showHeader={!compact}
          tableLayout={compact ? "fixed" : undefined}
          scroll={compact ? undefined : { x: 720 }}
          locale={{ emptyText: <Empty description={posts.length ? "Không có bài khớp bộ lọc." : "Chưa có bài nào — bấm Viết bài để bắt đầu."} /> }}
          onRow={(p) => ({ onClick: () => navigate(`/posts/${p.id}`), style: { cursor: "pointer" } })}
          columns={(compact ? cards : (c: Columns) => c)([
            {
              key: "cover",
              width: 84,
              render: (_, p) =>
                p.cover ? (
                  <img src={imageUrl(p.cover, 64, true)} alt="" style={{ width: 64, height: 48, objectFit: "cover", borderRadius: 6, display: "block" }} />
                ) : (
                  <div style={{ width: 64, height: 48, borderRadius: 6, background: "#eee9de" }} />
                ),
            },
            {
              title: "Bài viết",
              key: "title",
              render: (_, p) => (
                <Flex vertical>
                  <Link to={`/posts/${p.id}`} onClick={(e) => e.stopPropagation()}>
                    <Typography.Text strong>
                      {p.pinned && <PushpinFilled style={{ color: "#876042", marginRight: 6 }} aria-label="Đang ghim" />}
                      {p.title}
                    </Typography.Text>
                  </Link>
                  <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
                    /cam-nang/{p.slug}
                  </Typography.Text>
                </Flex>
              ),
            },
            { title: "Chủ đề", key: "topic", width: 150, render: (_, p) => topics.byId.get(p.topic)?.name ?? p.topic },
            { title: "Trạng thái", key: "status", width: 110, render: (_, p) => <Tag color={p.published ? "success" : "default"}>{p.published ? "Đã đăng" : "Nháp"}</Tag> },
            { title: "Cập nhật", key: "updated", width: 130, render: (_, p) => dayjs(p.updatedAt).format("DD/MM/YYYY HH:mm") },
          ])}
        />
      </Card>
    </Flex>
  );
}
