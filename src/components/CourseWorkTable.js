import { Collapse } from 'antd';
import courseWorkData from '@site/src/data/courseWork.js';
import CourseWorkList from './CourseWorkList';

// Shared with the weight bar on the homepage: a single teal ramp, lightest to darkest.
export const WORK_COLORS = ['#7fd1cb', '#3fb2ad', '#13878c', '#0b555b'];

const CourseWorkTable = () => (
    <Collapse
        className="coursework-collapse"
        expandIconPlacement="end"
        items={courseWorkData.items.map((item, index) => ({
            key: index.toString(),
            label: (
                <span className="coursework-label">
                    <i className="coursework-dot" style={{ background: WORK_COLORS[index % WORK_COLORS.length] }} />
                    {item.name}
                </span>
            ),
            extra: (
                <span className="coursework-extra">
                    <span className="coursework-pill">共 {item.cnt} 次</span>
                    <span className="coursework-pill is-strong">{item.ratio}</span>
                </span>
            ),
            children: <CourseWorkList items={courseWorkData.detail[item.key]} />
        }))}
    />
);

export default CourseWorkTable;
