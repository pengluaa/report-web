#  v1.0上报文档

## SDK 简介

1. 使用步骤
   1. 引入js
   2. 实例上报
   3. 使用sdk上报
2. 示例方法

## 实例参数

| 参数           | 类型       | 是否必填 | 描述                                                 | 示例值                         |
| -------------- | ---------- | -------- | ---------------------------------------------------- | ------------------------------ |
| appKey         | String     | 是       | 大数据分配给项目的key                                | c8bd592c0ce7a1en               |
| exposeProp     | String     | 是       | 需要曝光的属性                                       | exposure-baz                   |
| exposeArea     | Number     | 否       | 曝光面积，默认值50                                   | 50                             |
| exposeTime     | Number     | 否       | 曝光多久上报，默认500，单位ms                        | 500                            |
| exposeClick    | Boolean    | 否       | 是否上报曝光区域点击事件,默认true                    | true                           |
| debug          | Boolean    | 否       | 是否开启debug，debug模式不进行上报，在控制台输出结果 | false                          |
| env            | String     | 否       | 上报环境，默认dev（正式为product）                   | dev                            |
| silent         | String     | 否       | 沉默模式不会自动上报页面事件                         | false                          |
| shouldDeviceId | Boolean    | 否       | 是否需要获取设备id                                   | false                          |
| reportUrl      | String     | 否       | 自定义上报地址                                       | http://120.205.22.111:9797/api |
| transformData  | Function[] | 否       | 数据上报数据转换                                     | 略                             |

示例

```javascript
var report = new BazReport({
	appKey: "xxx",
  	debug: true,
    env: "dev",
    silent: false,
    transformData: [
        function (datas) {
          return datas;
        }
    ]
  })
```



## 暴露方法

#### 设置基础信息：setCommonInfo

| 参数   | 类型   | 是否必填 | 描述 | 示例值           |
| ------ | ------ | -------- | ---- | -------------------------- |
| network | String | 否 | 网络类型 | 4G/wifi/3G |
| appChannel | String | 否 | 渠道名称 | app_share |
| ip | String | 否 | ip地址 | 192.168.0.1 |
| deviceType | String | 是 | 客户端类型 | iOS/Andriod/PC/Ipad |
| browser | String | 否 | 浏览器名称 | Google |
| userId | String | 否 | 用户id | 11111 |
| system | String | 是 | 操作系统 | Android |
| systemVersion | String | 否 | 操作系统版本 | 9.0 |
| clientVersion | String | 是 | 客户端版本 | 8.5 |

示例

```javascript
report.setCommonInfo({
    network: "4g",
    clientVersion: "8.4",
    browser: "Google"
    userId: "1111",
    ...
});
```



#### 页面：pageStart

| 参数           | 类型   | 是否必填 | 描述                                                        | 示例值                            |
| -------------- | ------ | -------- | ----------------------------------------------------------- | --------------------------------- |
| clientTime     | String | 否       | 事件时间，无需填写sdk自动处理。                             | 1605607751571                     |
| eventId        | String | 否       | 事件名称，无需填写sdk自动处理。                             | pageview                          |
| pageId         | String | 是       | 浏览页面的id                                                | user_center                       |
| pageName       | String | 是       | 浏览页面的名称                                              | 个人中心                          |
| pageType       | String | 是       | 浏览页面的类型                                              | user_center                       |
| current_url    | String | 否       | 元素所在页面的页面地址，如果为空则sdk自动填写。             | http://localhost:8080/index       |
| referrer_url   | String | 否       | 元素所在页面的前一个页面的页面地址，如果为空则sdk自动填写。 | http://localhost:8080             |
| page_view_time | String | 否       | 当前页面的浏览时长，无需填写sdk自动处理。                   |                                   |
| dataMap        | Object | 否       | 扩展字段                                                    | {goods_id: 123, special_id: 1234} |

#### 页面：pageShow

​	**参数同pageStart**



#### 页面：pageEnd

| 参数   | 类型   | 是否必填 | 描述         | 示例值      |
| ------ | ------ | -------- | ------------ | ----------- |
| pageId | String | 是       | 浏览页面的id | user_center |



#### 点击：click

| 参数             | 类型   | 是否必填 | 描述                                                      | 示例值                            |
| ---------------- | ------ | -------- | --------------------------------------------------------- | --------------------------------- |
| targetId         | String | 是       | 元素的id                                                  | home                              |
| targetName       | String | 是       | 元素的名称                                                | 首页                              |
| target_link_type | String | 否       | 跳转类型                                                  | 链接                              |
| pageId           | String | 是       | 元素所在的页面                                            | download_float                    |
| target_position  | String | 否       | 元素所在的模版                                            | home_head                         |
| target_type      | String | 否       | 配置模版的类型                                            | home7                             |
| target_order     | String | 否       | 元素所在的模版位置                                        | 1                                 |
| current_url      | String | 否       | 元素所在页面的页面地址，如果为空则sdk自动填写             | http://localhost:8080/index       |
| target_url       | String | 否       | 点击元素跳转的页面地址                                    | http://localhost:8080/home        |
| referrer_url     | String | 否       | 元素所在页面的前一个页面的页面地址，如果为空则sdk自动填写 | http://localhost:8080             |
| dataMap          | Object | 否       | 扩展字段                                                  | {goods_id: 123, special_id: 1234} |

#### 页面：error

| 参数           | 类型   | 是否必填 | 描述                               | 示例值                                       |
| -------------- | ------ | -------- | ---------------------------------- | -------------------------------------------- |
| errorType      | String | 是       | 错误类型                           | bz_ctr=member_order&bz_func=transport_notice |
| errorCode      | String | 是       | 服务器或者接口返回的错误码         | 500                                          |
| errorDesc      | String | 是       | 前端错误摘要                       | Expected                                     |
| error_class_1  | String | 是       | server-服务器；interface-接口      | server                                       |
| error_class_2  | String | 否       | 错误二级分类                       | low_response                                 |
| responseTime   | String | 是       | 服务器或者接口的响应时长，毫秒级别 | 1640770265267                                |
| interfaceParas | String | 是       | 发生错误时的请求参数               | order_id=xx                                  |

#### 点击：intercept

可拦截类型：**exposure** | **click**

如果回调返回false则不进行上报

示例

```javascript
report.intercept("click", function (datas) {
    datas.dataMap.testClick = "test_click"
});
```

```javascript
report.intercept("click", function (datas) {
    return false;
});
```

## 注意事项

1. 曝光事件元素会自动上报点击事件 如果不需要自动上报可修改实例exposeClick参数进行上报
2. 曝光事件会在曝光开始进行上报，可以在拦截方法里判断 **time** 字段进行上报