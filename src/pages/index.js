import Layout from '@theme/Layout';
import React from "react";
import { Tabs } from 'antd';
import HeroSection from "@site/src/components/HeroSection";
import InfoCard from "@site/src/components/InfoCard";
import CourseWorkTable, { WORK_COLORS } from "@site/src/components/CourseWorkTable";
import FileCard from "@site/src/components/FileCard";
import courseWorkData from "@site/src/data/courseWork.js";
import { getTheoryMaterials, getLabMaterials } from "@site/src/data/courseResource.js";
import "@site/src/css/homepage.css";
import {
    BookOutlined,
    ExperimentOutlined,
    FieldTimeOutlined,
    FileTextOutlined,
    InfoCircleOutlined,
    ScheduleOutlined,
} from "@ant-design/icons";

// Section Header component
const SectionHeader = ({ icon, title }) => (
    <div className="section-header">
        <span className="section-header-icon">{icon}</span>
        <h2 className="section-header-title">{title}</h2>
    </div>
);

// Materials Grid component
const MaterialsGrid = ({ items }) => (
    <div className="materials-grid">
        {items.map((item, index) => (
            <FileCard key={index} file_type={item.file_type} name={item.name} size={item.size} link={item.link} />
        ))}
    </div>
);

// Stacked bar showing how the final grade is composed
const WeightBar = ({ items }) => (
    <div className="weight-bar">
        <div className="weight-bar-track">
            {items.map((item, i) => (
                <div
                    key={item.key}
                    className="weight-bar-seg"
                    style={{ flexGrow: parseFloat(item.ratio), '--seg-color': WORK_COLORS[i % WORK_COLORS.length] }}
                    title={`${item.name} ${item.ratio}`}
                >
                    <span className="weight-bar-pct">{item.ratio}</span>
                </div>
            ))}
        </div>
        <div className="weight-bar-legend">
            {items.map((item, i) => (
                <span key={item.key} className="weight-bar-key">
                    <i style={{ background: WORK_COLORS[i % WORK_COLORS.length] }} />
                    {item.name}
                    <b>{item.ratio}</b>
                </span>
            ))}
        </div>
    </div>
);

const COURSE_INFO = [
    { label: '理论课程', time: '周一 3-5 节', place: '玉泉 教4-310' },
    { label: '实验教学', time: '周一 11-13 节', place: '玉泉 曹光彪西-304' },
    { label: '实验实践', time: '周一 11-13 节', place: '玉泉 曹光彪西-302' },
];

export default function Home() {
    const theoryMaterials = getTheoryMaterials();
    const labMaterials = getLabMaterials();

    const tabItems = [
        {
            key: 'theory',
            label: (
                <span className="materials-tab">
                    <BookOutlined />
                    理论课程
                    <span className="materials-tab-count">{theoryMaterials.length}</span>
                </span>
            ),
            children: <MaterialsGrid items={theoryMaterials} />
        },
        {
            key: 'lab',
            label: (
                <span className="materials-tab">
                    <ExperimentOutlined />
                    实验课件
                    <span className="materials-tab-count">{labMaterials.length}</span>
                </span>
            ),
            children: <MaterialsGrid items={labMaterials} />
        }
    ];

    return (
        <Layout
            title="计算机网络 Computer Network"
            description="浙江大学 26-27学年秋冬学期计算机网络课程实验网站">

            {/* Hero Section */}
            <HeroSection />

            {/* Main Content */}
            <main className="homepage-main">
                {/* Info Cards Section */}
                <section className="info-section">
                    <InfoCard icon={<FieldTimeOutlined />} title="课程信息">
                        <dl className="info-rows">
                            {COURSE_INFO.map((row) => (
                                <div className="info-row" key={row.label}>
                                    <dt>{row.label}</dt>
                                    <dd>
                                        <span className="info-time">{row.time}</span>
                                        <span className="info-place">{row.place}</span>
                                    </dd>
                                </div>
                            ))}
                            <div className="info-row">
                                <dt>课程网站</dt>
                                <dd>
                                    <a href="http://10.214.0.253/network/exercise/index.php">计算机网络课程网站</a>
                                </dd>
                            </div>
                        </dl>
                    </InfoCard>
                    <InfoCard icon={<InfoCircleOutlined />} title="预修要求">
                        <p className="info-text">
                            有编程基础，最好熟练掌握C语言；学习数据结构、计算机组成、操作系统等课程；能用高级程序设计语言进行程序设计。
                        </p>
                        <p className="info-text">
                            掌握计算机硬件工作原理，对CPU、存储器、I/O系统、中断等有全面的了解。
                        </p>
                    </InfoCard>
                </section>

                {/* Schedule Section */}
                <section id="schedule" className="schedule-section">
                    <SectionHeader icon={<ScheduleOutlined />} title="考核形式" />
                    <WeightBar items={courseWorkData.items} />
                    <CourseWorkTable />
                </section>

                {/* Materials Section */}
                <section className="materials-section">
                    <SectionHeader icon={<FileTextOutlined />} title="课程课件" />
                    <Tabs
                        items={tabItems}
                        defaultActiveKey="theory"
                        size="large"
                    />
                </section>
            </main>
        </Layout>
    );
}
