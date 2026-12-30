import * as echarts from 'echarts/core';
import { LineChart, SankeyChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { animate, stagger } from 'motion';
import 'number-flow';
echarts.use([LineChart, SankeyChart, GridComponent, TooltipComponent, SVGRenderer]);
window.Lib = { echarts, animate, stagger };
