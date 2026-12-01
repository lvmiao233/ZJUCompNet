import Link from '@docusaurus/Link';
import RoutingField from './RoutingField';
import '../css/homepage.css';

const HeroSection = () => (
    <section className="cn-hero">
        <RoutingField />
        <div className="cn-hero-inner">
            <h1 className="cn-hero-title">
                <span className="cn-hero-title-zh">计算机网络</span>
                <span className="cn-hero-title-en">Computer Network</span>
            </h1>
            <p className="cn-hero-tagline">浙江大学 26-27学年 秋冬学期</p>
            <div className="cn-hero-actions">
                <Link to="/docs/intro/" className="cn-btn cn-btn-primary">实验文档</Link>
                <Link to="/notes/intro/" className="cn-btn cn-btn-ghost">课程解析</Link>
            </div>
        </div>
    </section>
);

export default HeroSection;
