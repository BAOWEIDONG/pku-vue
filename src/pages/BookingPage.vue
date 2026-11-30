<template>
  <div class="flow booking-flow">
    <header class="flow__bar">
      <button class="icon-button" type="button" aria-label="关闭" @click="closeFlow">
        <AppIcon name="x" :size="17" />
      </button>
      <div>
        <strong>{{ step === 1 ? "发起预约" : "确认预约" }}</strong>
        <small>企业健康活动</small>
      </div>
      <span class="flow__step">{{ step }}/2</span>
    </header>

    <div class="flow__body">
      <div class="booking-steps" :class="{ 'is-step-two': step >= 2 }">
        <span class="booking-steps__track" aria-hidden="true"><i></i></span>
        <div class="booking-steps__item is-active">
          <span>1</span>
          <strong>活动需求</strong>
          <small>地点 · 服务 · 专家</small>
        </div>
        <div class="booking-steps__item" :class="{ 'is-active': step >= 2 }">
          <span>2</span>
          <strong>确认提交</strong>
          <small>核对信息并提交</small>
        </div>
      </div>

      <div v-if="validationIssues.length" class="booking-validation-summary" role="alert">
        <div class="booking-validation-summary__head">
          <AppIcon name="alert" :size="16" />
          <div>
            <strong>还有 {{ validationIssues.length }} 项需要补充</strong>
            <small>点击问题可直接定位到对应位置</small>
          </div>
        </div>
        <ul>
          <li v-for="issue in validationIssues" :key="issue.key">
            <button type="button" @click="focusIssue(issue.focus)">{{ issue.message }}</button>
          </li>
        </ul>
      </div>

      <template v-if="step === 1">
        <section
          class="flow-section"
          :class="{ 'is-invalid': sectionInvalid('address') }"
          data-booking-error="address"
        >
          <div class="flow-section__head">
            <h2>活动地点</h2>
            <span>先确定活动城市，专家与主题将按城市匹配</span>
          </div>
          <div class="field-row">
            <div class="field">
              <label>省份</label>
              <AppSelect
                v-model="form.province"
                :options="provinces"
                title="选择省份"
                @change="onProvinceChange"
              />
            </div>
            <div class="field">
              <label>城市</label>
              <AppSelect
                v-model="form.city"
                :options="cities"
                title="选择城市"
                @change="onCityChange"
              />
            </div>
          </div>
          <div class="field">
            <label>详细地址 <em>*</em></label>
            <input
              v-model.trim="form.address"
              type="text"
              placeholder="请输入活动详细地点，如：XX路XX号XX大厦"
            />
          </div>
          <div class="field">
            <label>场地名称 <span>选填</span></label>
            <input v-model.trim="form.venueName" type="text" placeholder="如：总部大楼 3 层报告厅" />
          </div>
          <span v-if="sectionInvalid('address')" class="field-error-text">
            <AppIcon name="alert" :size="11" /> {{ issueText("address") }}
          </span>
        </section>

        <section class="flow-section" :class="{ 'is-invalid': sectionInvalid('service') }">
          <div class="flow-section__head">
            <h2>服务类型</h2>
            <span>选择到企服务形式</span>
          </div>
          <div class="choice-row choice-row--three">
            <button
              v-for="item in SERVICES"
              :key="item.id"
              class="choice-card"
              :class="{ 'is-active': service === item.id }"
              type="button"
              @click="setService(item.id)"
            >
              <span><AppIcon :name="serviceIcon(item.id)" :size="17" /></span>
              <strong>{{ item.short }}</strong>
              <small>{{ item.desc }}</small>
            </button>
          </div>
        </section>

        <section
          class="flow-section"
          :class="{ 'is-invalid': sectionInvalid('doctor') }"
          data-booking-error="doctor"
        >
          <div class="flow-section__head">
            <h2>专家 <em>*</em></h2>
            <span>必选 · 已选专家可直接继续</span>
          </div>
          <div class="booking-doctor-list">
            <p class="booking-doctor__note">
              <AppIcon name="sparkles" :size="12" />
              专家为必选项。{{ doctorFilterText }}
            </p>
            <div class="booking-doctor__search">
              <AppIcon name="search" :size="14" />
              <input
                v-model.trim="doctorSearch"
                type="search"
                placeholder="搜索专家姓名、科室或擅长方向"
                autocomplete="off"
              />
              <button v-if="doctorSearch" type="button" aria-label="清空搜索" @click="doctorSearch = ''">
                <AppIcon name="x" :size="11" />
              </button>
            </div>
            <div v-if="themeMonth && service === '讲座'" class="booking-doctor__filter">
              <span><AppIcon name="leaf" :size="13" /></span>
              <span>
                <strong>
                  {{
                    selectedTopic
                      ? "课题已限定专家"
                      : lockedMonth
                        ? `${themeMonth} 月时令主题已筛选`
                        : `${themeMonth} 月时令主题优先推荐`
                  }}
                </strong>
                <small>
                  {{
                    selectedTopic
                      ? "切换课题或取消当前课题后，候选专家会同步更新。"
                      : lockedMonth
                        ? "仅展示可承接本月已配置主题的专家。"
                        : "带“本月主题”标签的专家优先展示，选择具体课题后会进一步收敛。"
                  }}
                </small>
              </span>
            </div>
            <div class="booking-doctor__status" :class="{ 'has-doctor': selectedExpert }">
              <span>
                {{ selectedExpert ? `已选专家 · ${selectedExpert.name}` : "尚未选择专家" }}
              </span>
            </div>
            <article
              v-for="row in visibleCandidateRows"
              :key="row.expert.id"
              class="booking-doctor"
              :class="{
                'is-active': selectedExpertId === row.expert.id,
                'is-unavailable': !row.bookable
              }"
            >
              <button class="booking-doctor__profile" type="button" @click="previewExpert(row.expert)">
                <img :src="expertThumbUrl(row.expert)" :alt="row.expert.name" loading="lazy" />
                <span>
                  <strong>
                    {{ row.expert.name }}
                    <span
                      class="booking-doctor__tier tier-tag"
                      :class="`tier-tag--${row.expert.tier}`"
                    >
                      {{ tierMeta(row.expert.tier).short }}
                    </span>
                    <span v-if="row.themeMatched" class="booking-doctor__theme-badge">
                      本月主题
                    </span>
                    <i>{{ row.expert.deptTitle }}</i>
                  </strong>
                  <small>
                    <strong class="hospital-name">{{ hospital?.name }}</strong>
                    ·
                    <b
                      class="booking-doctor__availability"
                      :class="`booking-doctor__availability--${row.status}`"
                    >
                      {{ row.label }}
                    </b>
                    · <em>查看简介</em>
                  </small>
                </span>
              </button>
              <button
                class="booking-doctor__select"
                :class="{ 'is-active': selectedExpertId === row.expert.id }"
                type="button"
                :aria-pressed="selectedExpertId === row.expert.id"
                :disabled="!row.bookable"
                @click="toggleExpert(row)"
              >
                <i class="booking-doctor__check">
                  <AppIcon v-if="selectedExpertId === row.expert.id" name="check" :size="12" />
                </i>
                <span>
                  {{
                    selectedExpertId === row.expert.id
                      ? "已选"
                      : row.bookable
                        ? "选择"
                        : "不可约"
                  }}
                </span>
              </button>
            </article>

            <div v-if="!candidateRows.length" class="inline-empty booking-demand-empty">
              <strong>{{ themeMonth ? "当前主题暂无可承接专家" : "当前医院暂无可选专家" }}</strong>
              <span>
                暂无同时满足服务类型、履约城市和可预约号源的专家。专家为必选项，请切换服务类型、调整活动城市或发起提需。
              </span>
              <button class="btn btn--soft btn--sm" type="button" @click="goDemand">
                <AppIcon name="send" :size="13" /> 发起提需
              </button>
            </div>
            <div v-else-if="!visibleCandidateRows.length" class="inline-empty">
              <strong>没有匹配「{{ doctorSearch }}」的专家</strong>
              <span>可清空搜索词，或调整服务类型、活动城市后重新查看。</span>
            </div>
            <div v-else-if="!bookableCount" class="inline-empty booking-demand-empty">
              <strong>当前没有可预约的专家</strong>
              <span>仍可查看专家资料，但不能直接提交预约，请发起提需由院方协调号源。</span>
              <button class="btn btn--soft btn--sm" type="button" @click="goDemand">
                <AppIcon name="send" :size="13" /> 发起提需
              </button>
            </div>
            <p v-if="selectedExpert" class="booking-hint">
              <AppIcon name="clock" :size="12" />
              {{ selectedExpert.leadDays }} 天预约周期 · 取消提前
              {{ selectedExpert.cancelDays }} 天；仅展示符合周期的可约日期。
            </p>
          </div>
          <span v-if="sectionInvalid('doctor')" class="field-error-text">
            <AppIcon name="alert" :size="11" /> {{ issueText("doctor") }}
          </span>
        </section>

        <section
          class="flow-section"
          :class="{ 'is-invalid': sectionInvalid('date') }"
          data-booking-error="date"
        >
          <div class="flow-section__head">
            <h2>期望日期 <em>*</em></h2>
            <span>号源按整天配置，不区分时段</span>
          </div>
          <div v-if="!selectedExpert" class="date-chip-list">
            <div class="inline-empty booking-date-locked">
              <strong>请先选择专家</strong>
              <span>选择专家后，这里只展示该专家实际配置且可预约的日期。</span>
            </div>
          </div>
          <div v-else class="date-chip-list">
            <button
              v-for="item in dateOptions"
              :key="item.date"
              class="date-chip"
              :class="{ 'is-active': date === item.date }"
              type="button"
              @click="selectDate(item.date)"
            >
              <strong>{{ item.label }}</strong>
              <span>{{ item.week }}</span>
            </button>
            <div v-if="!dateOptions.length" class="inline-empty booking-demand-empty">
              <strong>
                {{
                  themeMonth
                    ? `该专家 ${themeMonth} 月暂无可约日期`
                    : "该专家暂无可约日期"
                }}
              </strong>
              <span>
                {{
                  themeMonth
                    ? "时令主题只能选择该主题月份内的号源；请更换专家或发起提需。"
                    : "请选择其他专家，或发起提需由医院运营人员电话沟通。"
                }}
              </span>
              <button class="btn btn--soft btn--sm" type="button" @click="goDemand">
                <AppIcon name="send" :size="13" /> 发起提需
              </button>
            </div>
          </div>
          <span v-if="sectionInvalid('date')" class="field-error-text">
            <AppIcon name="alert" :size="11" /> {{ issueText("date") }}
          </span>
        </section>

        <section
          class="flow-section"
          :class="{ 'is-invalid': sectionInvalid('topic') }"
          data-booking-error="topic"
        >
          <div class="flow-section__head">
            <h2>活动需求</h2>
            <span>{{ demandHint }}</span>
          </div>
          <div v-if="service === '讲座'" class="booking-topic-month">
            <span class="booking-topic-month__icon"><AppIcon name="leaf" :size="15" /></span>
            <span>
              <strong>{{ themeMonth || currentMonthValue }} 月时令主题</strong>
              <small>
                {{
                  date
                    ? `已按预约日期 ${formatDateZh(date)} 匹配`
                    : themeMonth
                      ? "已按所选主题月份展示"
                      : "尚未选择日期，暂展示当前月"
                }}
              </small>
              <small v-if="!date && themeMonth && themeMonth !== currentMonthValue" class="booking-topic-readonly">
                非本月时令主题仅供浏览，可直接填写自定义主题
              </small>
            </span>
          </div>
          <div
            v-if="selectedTopicRow"
            class="booking-topic-coverage"
            :class="selectedTopicRow.available ? 'is-available' : 'is-unavailable'"
          >
            <AppIcon name="mapPin" :size="13" />
            <span>
              <strong>
                {{ selectedTopicRow.available ? "当前城市可预约" : "当前城市不可预约" }}
              </strong>
              <small>
                「{{ selectedTopicRow.topic.title }}」履约地：{{ selectedTopicRow.coverage }}；
                {{
                  selectedTopicRow.available
                    ? "与本次活动城市匹配"
                    : `不含${form.city}，请更换课题`
                }}
              </small>
            </span>
          </div>
          <div v-if="service === '讲座'" class="topic-chip-list">
            <div
              v-for="row in visibleTopicRows"
              :key="row.topic.id"
              class="topic-chip"
              :class="{
                'is-active': selectedTopicId === row.topic.id,
                'is-unavailable': !row.available,
                'is-readonly': row.available && !row.selectable
              }"
            >
              <button
                class="topic-chip__preview"
                type="button"
                :title="`履约地：${row.coverage}`"
                @click="openTheme(row)"
              >
                <span class="topic-chip__main">
                  <i>{{ row.topic.dept }}</i>{{ row.topic.title }}
                </span>
                <small>
                  <AppIcon name="mapPin" :size="9" />
                  {{ row.coverage }}{{ topicSuffix(row) }}
                </small>
              </button>
              <button
                class="topic-chip__select"
                :class="{ 'is-active': selectedTopicId === row.topic.id }"
                type="button"
                :disabled="!row.selectable"
                @click="toggleTopic(row)"
              >
                {{
                  selectedTopicId === row.topic.id
                    ? "已选"
                    : !row.available
                      ? "不可约"
                      : !row.selectable
                        ? "非本月"
                        : "选择"
                }}
              </button>
            </div>
            <div v-if="!visibleTopicRows.length" class="inline-empty">
              {{
                selectedExpert
                  ? `该专家 ${themeMonth || currentMonthValue} 月暂未绑定本城市讲座课题，可在下方填写自定义主题。`
                  : `${themeMonth || currentMonthValue} 月主题暂无可选课题，可在下方填写自定义主题。`
              }}
            </div>
          </div>
          <div v-else class="inline-empty">
            {{
              service === "健康咨询"
                ? "健康咨询不展示讲座课题，请填写咨询方向或人群健康需求。"
                : "1V1 报告解读不关联讲座课题，可直接填写报告解读方向。"
            }}
          </div>
          <div class="field">
            <label>
              活动主题 <em>*</em>
              <span>{{ selectedTopic ? "已选时令主题 · 不可修改" : topicFieldHint }}</span>
            </label>
            <input
              v-model.trim="form.activityTheme"
              type="text"
              :readonly="Boolean(selectedTopic)"
              :class="{ 'is-locked': Boolean(selectedTopic) }"
              placeholder="如：职场人群心血管风险识别"
            />
            <span v-if="selectedTopic" class="field-help booking-topic-lock-help">
              <AppIcon name="lock" :size="10" />
              课题名称由院方统一配置，取消时令主题后可自定义。
            </span>
          </div>
          <div class="field-row">
            <div class="field">
              <label>参与人群 <em>*</em></label>
              <input v-model.trim="form.participants" type="text" placeholder="如：企业员工 / 高客" />
            </div>
            <div class="field">
              <label>预计人数 <em>*</em></label>
              <input
                v-model.number="form.estimatedPeople"
                type="number"
                inputmode="numeric"
                min="1"
                placeholder="如：80"
              />
            </div>
          </div>
          <div class="field">
            <label>补充说明 <span>选填</span></label>
            <textarea
              v-model.trim="form.clientNote"
              placeholder="可填写人群特点、场地条件、期望时段或其他要求"
            ></textarea>
          </div>
          <span v-if="sectionInvalid('topic')" class="field-error-text">
            <AppIcon name="alert" :size="11" /> {{ issueText("topic") }}
          </span>
        </section>

        <section class="flow-section">
          <div class="flow-section__head">
            <h2>联系人</h2>
            <span>默认带入登录信息</span>
          </div>
          <div class="field-row">
            <div class="field">
              <label>联系人</label>
              <input :value="session.currentUser?.name" type="text" readonly />
            </div>
            <div class="field">
              <label>联系电话</label>
              <input :value="session.currentUser?.contactPhone || session.currentUser?.phone" type="tel" readonly />
            </div>
          </div>
        </section>
      </template>

      <template v-else>
        <div class="summary-card summary-card--hero">
          <span class="summary-card__label">
            <AppIcon name="calendar" :size="14" /> 活动预约
          </span>
          <h2>{{ form.activityTheme || "由院方结合时令主题推荐" }}</h2>
          <div class="summary-card__pills">
            <span>{{ serviceLabel }}</span>
            <span>{{ formatDateZh(date) }}</span>
            <span>{{ hospital?.name }}</span>
          </div>
        </div>
        <div class="summary-list">
          <div>
            <span>专家</span>
            <strong>{{ selectedExpert?.name }} · {{ selectedExpert?.deptTitle }}</strong>
          </div>
          <div>
            <span>活动地点</span>
            <strong>{{ form.province }} {{ form.city }} {{ form.address }}</strong>
          </div>
          <div v-if="form.venueName"><span>场地名称</span><strong>{{ form.venueName }}</strong></div>
          <div v-if="selectedTopicRow">
            <span>主题履约地</span>
            <strong>
              {{ selectedTopicRow.coverage }} ·
              {{ selectedTopicRow.available ? "当前城市可预约" : "当前城市不可预约" }}
            </strong>
          </div>
          <div><span>参与人群</span><strong>{{ form.participants }}</strong></div>
          <div><span>预计人数</span><strong>{{ form.estimatedPeople }} 人</strong></div>
          <div>
            <span>联系人</span>
            <strong>
              {{ session.currentUser?.name }} ·
              <a class="tel-link" :href="`tel:${session.currentUser?.contactPhone || session.currentUser?.phone}`">
                {{ session.currentUser?.contactPhone || session.currentUser?.phone }}
              </a>
            </strong>
          </div>
          <div v-if="form.clientNote"><span>补充说明</span><strong>{{ form.clientNote }}</strong></div>
        </div>
        <div class="process-note">
          <strong><AppIcon name="alert" :size="14" /> 提交后流程</strong>
          <p>
            提交后进入“待接单”。医院运营接单后显示具体项目对接人，并填写活动主题、时间、地点、课题大纲与项目组成员；机构确认方案后预约正式生效。
          </p>
        </div>
        <label
          class="check-row check-row--block"
          :class="{ 'is-invalid': sectionInvalid('agree') }"
          data-booking-error="agree"
        >
          <input v-model="agreed" type="checkbox" />
          <span>我已确认以上信息，并同意由院方项目组联系确认活动细节。</span>
        </label>
        <span v-if="sectionInvalid('agree')" class="field-error-text">
          <AppIcon name="alert" :size="11" /> {{ issueText("agree") }}
        </span>
      </template>
    </div>

    <footer class="flow__footer">
      <button
        v-if="step === 1"
        class="btn btn--primary btn--block"
        type="button"
        @click="nextStep"
      >
        下一步，确认信息 <AppIcon name="arrowRight" :size="15" />
      </button>
      <template v-else>
        <button class="btn btn--ghost" type="button" @click="step = 1">上一步</button>
        <button class="btn btn--primary" type="button" :disabled="submitting" @click="submit">
          {{ submitting ? "正在锁定号源…" : "提交预约" }}
          <AppIcon v-if="!submitting" name="check" :size="15" />
        </button>
      </template>
    </footer>

    <Teleport to="body">
      <div
        v-if="previewDoctor"
        class="sheet-backdrop booking-preview-backdrop"
        @click.self="previewDoctor = null"
      >
        <section
          class="sheet booking-doctor-preview"
          role="dialog"
          aria-modal="true"
          @touchstart.passive="onSheetTouchStart"
          @touchmove="onSheetTouchMove"
          @touchend="onDoctorSheetTouchEnd"
        >
          <div class="sheet__grabber doctor-hero__grabber"></div>
          <header class="doctor-hero">
            <div class="doctor-hero__bg"></div>
            <div class="doctor-hero__top">
              <span class="tier-tag" :class="`tier-tag--${previewDoctor.tier}`">
                {{ tierMeta(previewDoctor.tier).short }}
              </span>
              <button class="doctor-hero__close" type="button" aria-label="关闭" @click="previewDoctor = null">
                <AppIcon name="x" :size="15" />
              </button>
            </div>
            <div class="doctor-hero__person">
              <img
                :src="expertAvatarUrl(previewDoctor)"
                :alt="previewDoctor.name"
                loading="lazy"
                decoding="async"
              />
              <div>
                <h1>{{ previewDoctor.name }}</h1>
                <p>{{ previewDoctor.deptTitle }}</p>
                <span>{{ previewDoctor.hospital }}</span>
              </div>
            </div>
            <div class="doctor-hero__meta">
              <span><AppIcon name="clock" :size="12" />{{ previewDoctor.leadDays }} 天预约周期</span>
              <span><AppIcon name="shield" :size="12" />取消提前 {{ previewDoctor.cancelDays }} 天</span>
              <span><AppIcon name="mapPin" :size="12" />{{ previewCoverage }}</span>
            </div>
          </header>
          <div class="sheet__body">
            <div class="doctor-sheet__content">
              <span class="doctor-services__label">可服务类型</span>
              <div class="doctor-services">
                <span v-for="item in previewServices" :key="item.id">
                  <AppIcon :name="serviceIcon(item.id)" :size="13" /> {{ item.label }}
                </span>
              </div>
              <div class="fact-grid">
                <div><small>履约机构</small><strong>{{ previewDoctor.hospital }}</strong></div>
                <div><small>科室 / 任职</small><strong>{{ previewDoctor.deptTitle }}</strong></div>
                <div><small>科室方向</small><strong>{{ previewDoctor.dept }}</strong></div>
                <div><small>履约城市</small><strong>{{ previewCoverage }}</strong></div>
              </div>
              <section class="detail-section">
                <h3><AppIcon name="star" :size="14" /> 擅长方向</h3>
                <p>{{ previewDoctor.specialty || "以院方最终确认的专家资料为准。" }}</p>
              </section>
              <section class="detail-section">
                <h3><AppIcon name="user" :size="14" /> 专家简介</h3>
                <div class="doctor-intro">{{ previewDoctor.intro || "专家简介请以院方最终确认资料为准。" }}</div>
              </section>
            </div>
          </div>
          <footer class="sheet__footer">
            <button class="btn btn--ghost" type="button" @click="previewDoctor = null">关闭</button>
            <button
              class="btn btn--primary"
              type="button"
              :disabled="previewRow && !previewRow.bookable"
              @click="selectPreviewDoctor"
            >
              {{ selectedExpertId === previewDoctor.id ? "已选择该专家" : "选择该专家" }}
              <AppIcon name="check" :size="15" />
            </button>
          </footer>
        </section>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="previewThemeRow && activeTheme"
        class="sheet-backdrop booking-preview-backdrop"
        @click.self="previewThemeRow = null"
      >
        <section
          class="sheet theme-sheet booking-theme-preview"
          role="dialog"
          aria-modal="true"
          @touchstart.passive="onSheetTouchStart"
          @touchmove="onSheetTouchMove"
          @touchend="onThemeSheetTouchEnd"
        >
          <div class="sheet__grabber theme-sheet__grabber"></div>
          <div class="theme-hero">
            <img
              :src="assetUrl(activeTheme.image)"
              alt=""
              loading="lazy"
              decoding="async"
            />
            <div class="theme-hero__shade"></div>
            <div class="theme-hero__top">
              <span><AppIcon name="leaf" :size="13" /> 时令主题 · 讲座</span>
              <div class="theme-hero__top-actions">
                <em v-if="themeMonth && themeMonth !== currentMonthValue" class="theme-readonly-badge">
                  <AppIcon name="history" :size="11" />
                  非本月主题 · 仅供浏览
                </em>
                <button type="button" aria-label="关闭" @click="previewThemeRow = null">
                  <AppIcon name="x" :size="15" />
                </button>
              </div>
            </div>
            <div class="theme-hero__copy">
              <span class="theme-hero__month">{{ themeMonth }}月</span>
              <h2>{{ themeHeadline(activeTheme.season) }}</h2>
              <p>{{ activeTheme.focus }}</p>
            </div>
          </div>
          <div class="sheet__body">
            <div class="theme-sheet__content">
              <div class="theme-intro">
                <span class="theme-kicker">THEME BRIEF</span>
                <p>{{ activeTheme.intro }}</p>
              </div>
              <div
                class="theme-city-check"
                :class="previewThemeRow.available ? 'is-available' : 'is-warning'"
              >
                <span class="theme-city-check__icon"><AppIcon name="mapPin" :size="15" /></span>
                <span class="theme-city-check__copy">
                  <small>本次活动中城市</small>
                  <strong>{{ form.province }} {{ form.city }}</strong>
                </span>
                <em>{{ previewThemeRow.available ? "当前城市可预约" : "当前城市不可预约" }}</em>
              </div>
              <section class="theme-section">
                <div class="theme-section__head">
                  <div><small>本月关注</small><h3>时令健康重点</h3></div>
                  <span>{{ hospital?.short || hospital?.name }}</span>
                </div>
                <div class="theme-focus-grid">
                  <div><span>重点关注</span><p>{{ activeTheme.diseases }}</p></div>
                  <div><span>适合行业</span><p>{{ activeTheme.industries }}</p></div>
                </div>
              </section>
              <section class="theme-section">
                <div class="theme-section__head">
                  <div><small>Lecture topics</small><h3>讲座课题</h3></div>
                  <span>{{ previewThemeRow.coverage }}</span>
                </div>
                <div class="theme-topic-list">
                  <button
                    v-for="row in allTopicRows"
                    :key="row.topic.id"
                    class="theme-topic-card"
                    :class="{
                      'is-focus': selectedTopicId === row.topic.id,
                      'is-unavailable': !row.available,
                      'is-readonly': row.available && !row.selectable
                    }"
                    type="button"
                    :disabled="!row.selectable"
                    @click="choosePreviewThemeTopic(row)"
                  >
                    <span class="theme-topic-card__dept">{{ row.topic.dept }}</span>
                    <strong>{{ row.topic.title }}</strong>
                    <small>{{ row.expert?.name }} · {{ row.topic.professionalTitle }}</small>
                    <em class="theme-topic-card__coverage">
                      <AppIcon name="mapPin" :size="10" /> {{ row.coverage }}
                    </em>
                    <i><AppIcon name="arrowRight" :size="13" /></i>
                  </button>
                </div>
              </section>
            </div>
          </div>
          <div class="theme-sheet__footer">
            <button class="theme-filter-btn" type="button" @click="previewThemeRow = null">
              返回预约
            </button>
            <button
              class="btn btn--primary"
              type="button"
              :disabled="!previewThemeRow.selectable"
              @click="choosePreviewThemeTopic(previewThemeRow)"
            >
              {{
                selectedTopicId === previewThemeRow.topic.id
                  ? "取消该主题"
                  : !previewThemeRow.available
                    ? "当前城市不可约"
                    : !previewThemeRow.selectable
                      ? "非本月仅供浏览"
                      : "选择该主题"
              }}
              <AppIcon name="check" :size="15" />
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { SERVICES } from "@/constants";
import { getChinaCities } from "@/data/bootstrap";
import { useBookingStore } from "@/stores/booking";
import { useCatalogStore } from "@/stores/catalog";
import { useSessionStore } from "@/stores/session";
import { useUiStore } from "@/stores/ui";
import {
  cityName,
  expertCoversCity,
  provinceName,
  tierMeta
} from "@/utils/coverage";
import { currentMonth, formatDateZh } from "@/utils/date";
import { expertAvatarUrl, expertThumbUrl, formatMonthDay } from "@/utils/expert";
import { assetUrl } from "@/utils/assets";
import AppIcon from "@/components/AppIcon.vue";
import AppSelect from "@/components/AppSelect.vue";

defineOptions({ name: "BookingPage" });

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const catalog = useCatalogStore();
const session = useSessionStore();
const ui = useUiStore();
const cityData = getChinaCities();
const provinces = Object.keys(cityData);
const currentMonthValue = currentMonth();
const step = ref(1);
const submitting = ref(false);
const agreed = ref(false);
const validationIssues = ref([]);
const submitted = ref(false);
const previewDoctor = ref(null);
const previewThemeRow = ref(null);
const doctorSearch = ref("");

const initialDoctor = catalog.expertById(String(route.query.doctorId || ""));
const hospitalId = ref(
  String(
    route.query.hospitalId ||
      initialDoctor?.hospitalId ||
      catalog.currentHospital?.id ||
      ""
  )
);
const hospital = computed(() => catalog.hospitalById(hospitalId.value));
const service = ref(
  initialDoctor?.services.includes(String(route.query.service))
    ? String(route.query.service)
    : String(route.query.service) === "讲座"
      ? "讲座"
      : initialDoctor?.services?.[0] || "讲座"
);
const selectedExpertId = ref(initialDoctor?.id || "");
const selectedTopicId = ref(String(route.query.topicId || ""));
const selectedTopicMonth = ref(0);
const date = ref("");
const lockedMonth = Number(route.query.month) || 0;

function regionPair(provinceValue, cityValue) {
  const province = provinceName(provinceValue);
  const citiesOfProvince = cityData[province];
  if (!citiesOfProvince?.length) return null;
  const city = cityName(cityValue, province);
  return {
    province,
    city: citiesOfProvince.includes(city) ? city : citiesOfProvince[0]
  };
}

/**
 * 与旧版 currentClientRegion 保持一致：
 * 路由带入 > 用户手动城市/定位 > 企业资料 > 当前履约医院 > 默认城市。
 */
function resolveClientRegion() {
  const fromRoute = regionPair(route.query.province, route.query.city);
  if (fromRoute) return fromRoute;
  if (catalog.preferences.regionChosen) {
    const preferred = regionPair(
      catalog.currentProvince,
      catalog.currentCity
    );
    if (preferred) return preferred;
  }
  const fromProfile = regionPair(
    session.currentUser?.province,
    session.currentUser?.city
  );
  if (fromProfile) return fromProfile;
  const fromHospital = regionPair(
    catalog.currentHospital?.province,
    catalog.currentHospital?.city
  );
  if (fromHospital) return fromHospital;
  return (
    regionPair(catalog.currentProvince, catalog.currentCity) || {
      province: "北京市",
      city: "北京市"
    }
  );
}

const initialRegion = resolveClientRegion();
const locationTouched = ref(
  Boolean(route.query.province || route.query.city)
);
const form = reactive({
  province: initialRegion.province,
  city: initialRegion.city,
  address: "",
  venueName: "",
  activityTheme: "",
  participants: "",
  estimatedPeople: "",
  clientNote: ""
});

watch(
  () => [
    catalog.preferences.regionChosen,
    catalog.preferences.province,
    catalog.preferences.city,
    catalog.preferences.locationStatus,
    catalog.currentHospital?.id
  ],
  () => {
    if (locationTouched.value) return;
    const region = resolveClientRegion();
    if (
      region.province === form.province &&
      region.city === form.city
    ) {
      return;
    }
    form.province = region.province;
    form.city = region.city;
    applyRegionChange();
  }
);

const cities = computed(() => cityData[form.province] || []);
const selectedExpert = computed(() => catalog.expertById(selectedExpertId.value));
const serviceLabel = computed(
  () => SERVICES.find((item) => item.id === service.value)?.label || service.value
);
const dateMonth = computed(() =>
  date.value ? Number(date.value.slice(5, 7)) : 0
);
const themeMonth = computed(
  () => lockedMonth || dateMonth.value || selectedTopicMonth.value || 0
);
const activeTheme = computed(() =>
  themeMonth.value && service.value === "讲座"
    ? catalog.themeFor(hospitalId.value, themeMonth.value)
    : null
);

function topicAvailable(topic) {
  return Boolean(
    activeTheme.value &&
      catalog.themeAvailableInCity(
        activeTheme.value,
        form.province,
        form.city,
        topic
      )
  );
}

const allTopicRows = computed(() => {
  if (!activeTheme.value || service.value !== "讲座") return [];
  return activeTheme.value.topics
    .filter((topic) => topic.active !== false)
    .map((topic) => {
      const available = topicAvailable(topic);
      return {
        topic,
        expert: topic.expertId ? catalog.expertById(topic.expertId) : null,
        available,
        selectable:
          available &&
          (!date.value ||
            (dateMonth.value > 0 && dateMonth.value === themeMonth.value)),
        coverage:
          catalog.topicCities(topic, activeTheme.value).join(" / ") || "待配置"
      };
    });
});
const selectedTopicRow = computed(() =>
  allTopicRows.value.find((row) => row.topic.id === selectedTopicId.value)
);
const selectedTopic = computed(() => selectedTopicRow.value?.topic || null);
const visibleTopicRows = computed(() => {
  if (!selectedExpertId.value) return allTopicRows.value;
  return allTopicRows.value.filter(
    (row) => row.topic.expertId === selectedExpertId.value
  );
});
const themeExpertIds = computed(
  () =>
    new Set(
      allTopicRows.value
        .filter((row) => row.available)
        .map((row) => row.topic.expertId)
        .filter(Boolean)
    )
);

const candidateRows = computed(() => {
  const useTopicCoverage = Boolean(selectedTopic.value || lockedMonth);
  const rows = catalog.publishedExperts
    .filter(
      (expert) =>
        expert.hospitalId === hospitalId.value &&
        expert.services?.includes(service.value) &&
        (useTopicCoverage ||
          expertCoversCity(expert, form.province, form.city))
    )
    .filter((expert) => {
      if (service.value !== "讲座") return true;
      if (selectedTopic.value?.expertId) {
        return expert.id === selectedTopic.value.expertId;
      }
      if (lockedMonth) {
        return themeExpertIds.value.has(expert.id);
      }
      return true;
    })
    .map((expert) => {
      const dates = catalog.availableDatesForExpert(expert.id, {
        month: themeMonth.value || undefined
      });
      return {
        expert,
        themeMatched:
          service.value === "讲座" &&
          !selectedTopic.value &&
          !lockedMonth &&
          themeExpertIds.value.has(expert.id),
        bookable: dates.length > 0,
        next: dates[0]?.date || "",
        status: dates.length ? "open" : "full",
        label: dates.length
          ? `可约 ${formatMonthDay(dates[0].date)}`
          : themeMonth.value
            ? `${themeMonth.value} 月暂无号源`
            : "暂无号源"
      };
    })
    .sort(
      (a, b) =>
        Number(b.bookable) - Number(a.bookable) ||
        Number(b.themeMatched) - Number(a.themeMatched) ||
        a.expert.tier.localeCompare(b.expert.tier) ||
        a.expert.name.localeCompare(b.expert.name, "zh-CN")
    );
  return rows;
});
const bookableCount = computed(
  () => candidateRows.value.filter((row) => row.bookable).length
);
const visibleCandidateRows = computed(() => {
  const q = doctorSearch.value.trim().toLowerCase();
  if (!q) return candidateRows.value;
  return candidateRows.value.filter((row) =>
    `${row.expert.name} ${row.expert.dept} ${row.expert.deptTitle} ${row.expert.specialty} ${row.expert.intro}`
      .toLowerCase()
      .includes(q)
  );
});
const previewRow = computed(() =>
  previewDoctor.value
    ? candidateRows.value.find((row) => row.expert.id === previewDoctor.value.id)
    : null
);
const previewCoverage = computed(() => {
  const labels = Array.isArray(previewDoctor.value?.coverageCities)
    ? previewDoctor.value.coverageCities
    : [previewDoctor.value?.coverage].filter(Boolean);
  return labels.join(" / ") || "待配置";
});
const previewServices = computed(() =>
  SERVICES.filter((item) => previewDoctor.value?.services?.includes(item.id))
);
const doctorFilterText = computed(() => {
  if (selectedExpert.value) {
    return `当前已选 ${selectedExpert.value.name}，其他符合条件专家仍可直接切换；再次点击当前专家即可取消选择。`;
  }
  if (selectedTopic.value) {
    return `已按课题「${selectedTopic.value.title}」筛选，仅展示对应主讲专家。`;
  }
  if (themeMonth.value && service.value === "讲座") {
    const matched = candidateRows.value.filter((row) => row.themeMatched).length;
    return matched
      ? `已优先展示 ${themeMonth.value} 月时令主题专家 ${matched} 位；其他可提供讲座且可约的专家仍可切换。`
      : `${themeMonth.value} 月暂无可承接当前城市主题的专家，可自选其他讲座专家或发起提需。`;
  }
  return `当前共 ${candidateRows.value.length} 位可提供「${serviceLabel.value}」的专家，${bookableCount.value} 位可约。`;
});

const dateOptions = computed(() => {
  if (!selectedExpert.value) return [];
  const monthFilter = lockedMonth || (selectedTopic.value ? themeMonth.value : 0);
  return catalog
    .availableDatesForExpert(selectedExpert.value.id, {
      month: monthFilter || undefined
    })
    .slice(0, 30)
    .map((item) => {
      const parsed = new Date(`${item.date}T00:00:00`);
      return {
        ...item,
        label: formatMonthDay(item.date),
        week: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][
          parsed.getDay()
        ]
      };
    });
});
const demandHint = computed(() => {
  if (service.value === "健康咨询") return "填写咨询方向与人群需求";
  if (service.value === "1V1报告解读") return "填写报告解读关注方向";
  return "时令主题可选，点击已选主题可取消";
});
const topicFieldHint = computed(() => {
  if (service.value === "健康咨询") return "填写咨询方向";
  if (service.value === "1V1报告解读") return "填写报告解读方向";
  return "可选预约月份主题，也可自定义";
});

watch(previewDoctor, (open) => {
  document.body.classList.toggle(
    "is-locked",
    Boolean(open || previewThemeRow.value)
  );
});

watch(previewThemeRow, (open) => {
  document.body.classList.toggle(
    "is-locked",
    Boolean(open || previewDoctor.value)
  );
});

onBeforeUnmount(() => {
  document.body.classList.remove("is-locked");
});

function serviceIcon(id) {
  if (id === "讲座") return "message";
  if (id === "健康咨询") return "stethoscope";
  return "users";
}

function setService(id) {
  service.value = id;
  doctorSearch.value = "";
  validationIssues.value = [];
  if (id !== "讲座") {
    selectedTopicId.value = "";
    selectedTopicMonth.value = 0;
    if (
      selectedExpert.value &&
      !selectedExpert.value.services?.includes(id)
    ) {
      selectedExpertId.value = "";
      date.value = "";
    }
  }
}

function toggleExpert(row) {
  validationIssues.value = [];
  if (selectedExpertId.value === row.expert.id) {
    selectedExpertId.value = "";
    date.value = "";
    if (selectedTopic.value) {
      selectedTopicId.value = "";
      selectedTopicMonth.value = 0;
      form.activityTheme = "";
    }
    return;
  }
  if (!row.bookable) {
    ui.error(
      row.status === "full"
        ? "该专家当前暂无可约号源，请选择其他专家或发起提需。"
        : "该专家不覆盖当前活动城市或服务类型。"
    );
    return;
  }
  selectedExpertId.value = row.expert.id;
  if (selectedTopic.value?.expertId && selectedTopic.value.expertId !== row.expert.id) {
    selectedTopicId.value = "";
    selectedTopicMonth.value = 0;
    form.activityTheme = "";
  } else if (!selectedTopic.value) {
    form.activityTheme = "";
  }
  if (date.value && !dateOptions.value.some((item) => item.date === date.value)) {
    date.value = "";
  }
}

function previewExpert(expert) {
  previewDoctor.value = expert;
}

let sheetStartY = 0;
let sheetDelta = 0;
let sheetEl = null;

function onSheetTouchStart(event) {
  const point = event.touches?.[0];
  if (!point) return;
  sheetStartY = point.clientY;
  sheetDelta = 0;
  sheetEl = event.currentTarget;
}

function onSheetTouchMove(event) {
  if (!sheetEl) return;
  const point = event.touches?.[0];
  if (!point) return;
  const scroller = sheetEl.querySelector(".sheet__body");
  if (scroller && scroller.scrollTop > 0) return;
  sheetDelta = Math.max(0, point.clientY - sheetStartY);
  if (sheetDelta > 0) {
    sheetEl.style.transform = `translateY(${sheetDelta}px)`;
    sheetEl.style.transition = "none";
  }
}

function resetSheetSwipe(shouldClose) {
  if (!sheetEl) return false;
  sheetEl.style.transform = "";
  sheetEl.style.transition = "";
  const close = shouldClose && sheetDelta > 96;
  sheetDelta = 0;
  sheetEl = null;
  return close;
}

function onDoctorSheetTouchEnd() {
  if (resetSheetSwipe(true)) previewDoctor.value = null;
}

function onThemeSheetTouchEnd() {
  if (resetSheetSwipe(true)) previewThemeRow.value = null;
}

function selectPreviewDoctor() {
  const row = previewRow.value;
  if (!row?.bookable) return;
  if (selectedExpertId.value !== row.expert.id) toggleExpert(row);
  previewDoctor.value = null;
}

function selectDate(value) {
  validationIssues.value = [];
  date.value = value;
  if (
    selectedTopicId.value &&
    !visibleTopicRows.value.some(
      (row) => row.topic.id === selectedTopicId.value && row.available
    )
  ) {
    selectedTopicId.value = "";
    selectedTopicMonth.value = 0;
    form.activityTheme = "";
  }
}

function toggleTopic(row) {
  if (!row.selectable) return;
  validationIssues.value = [];
  if (selectedTopicId.value === row.topic.id) {
    selectedTopicId.value = "";
    selectedTopicMonth.value = 0;
    form.activityTheme = "";
    return;
  }
  selectedTopicId.value = row.topic.id;
  selectedTopicMonth.value = themeMonth.value || activeTheme.value?.month || currentMonthValue;
  form.activityTheme = row.topic.title;
  if (row.topic.expertId) {
    const expert = catalog.expertById(row.topic.expertId);
    if (expert && expert.services?.includes(service.value)) {
      selectedExpertId.value = expert.id;
      if (date.value && !dateOptions.value.some((item) => item.date === date.value)) {
        date.value = "";
      }
    }
  }
}

function openTheme(row) {
  previewThemeRow.value = row;
}

function choosePreviewThemeTopic(row) {
  toggleTopic(row);
  previewThemeRow.value = null;
}

function themeHeadline(value) {
  return String(value || "").replace(/^[（(][^）)]+[）)]\s*/, "");
}

function onProvinceChange() {
  locationTouched.value = true;
  form.city = cities.value[0] || "";
  applyRegionChange();
}

function onCityChange() {
  locationTouched.value = true;
  applyRegionChange();
}

function applyRegionChange() {
  validationIssues.value = [];
  if (selectedTopic.value && !topicAvailable(selectedTopic.value)) {
    selectedTopicId.value = "";
    selectedTopicMonth.value = 0;
    form.activityTheme = "";
  }
  if (
    selectedExpert.value &&
    !candidateRows.value.some(
      (row) => row.expert.id === selectedExpert.value.id
    )
  ) {
    selectedExpertId.value = "";
    date.value = "";
  }
}

function validate() {
  const issues = [];
  if (!selectedExpertId.value) {
    issues.push({
      key: "doctor",
      focus: "doctor",
      message: "请选择专家；若暂无合适专家，请发起提需。"
    });
  } else if (!selectedExpert.value?.services?.includes(service.value)) {
    issues.push({
      key: "doctor",
      focus: "doctor",
      message: "当前专家不支持所选服务类型，请重新选择。"
    });
  }
  if (!date.value) {
    issues.push({ key: "date", focus: "date", message: "请选择可预约日期。" });
  }
  if (!form.address) {
    issues.push({ key: "address", focus: "address", message: "请填写详细活动地址。" });
  }
  if (!form.activityTheme) {
    issues.push({ key: "topic", focus: "topic", message: "请填写或选择活动主题。" });
  }
  if (!form.participants) {
    issues.push({ key: "topic", focus: "topic", message: "请填写参与人群。" });
  }
  if (!form.estimatedPeople || Number(form.estimatedPeople) <= 0) {
    issues.push({ key: "topic", focus: "topic", message: "请填写正确的预计人数。" });
  }
  if (selectedTopicRow.value && !selectedTopicRow.value.available) {
    issues.push({
      key: "topic",
      focus: "topic",
      message: "所选时令主题不覆盖当前活动城市，请更换课题。"
    });
  } else if (selectedTopicRow.value && !selectedTopicRow.value.selectable) {
    issues.push({
      key: "topic",
      focus: "topic",
      message: "非本月时令主题仅供浏览，请取消该主题后直接填写自定义主题。"
    });
  }
  validationIssues.value = issues;
  return issues.length === 0;
}

function nextStep() {
  if (!validate()) {
    ui.error(validationIssues.value[0].message);
    focusIssue(validationIssues.value[0].focus);
    return;
  }
  step.value = 2;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function submit() {
  const issues = [...validationIssues.value];
  if (!agreed.value) {
    issues.push({
      key: "agree",
      focus: "agree",
      message: "请勾选确认信息后再提交。"
    });
  }
  validationIssues.value = issues;
  if (issues.length) {
    ui.error(issues[0].message);
    focusIssue(issues[0].focus);
    return;
  }
  submitting.value = true;
  const result = await booking.createAppointment({
    serviceType: service.value,
    hospitalId: hospitalId.value,
    doctorId: selectedExpertId.value,
    date: date.value,
    activityTheme: form.activityTheme,
    participants: form.participants,
    estimatedPeople: form.estimatedPeople,
    province: form.province,
    city: form.city,
    venueName: form.venueName,
    address: form.address,
    clientNote: form.clientNote,
    topicId: selectedTopic.value?.id || "",
    topicTitle: selectedTopic.value?.title || "",
    themeMonth: selectedTopic.value ? themeMonth.value : null
  });
  submitting.value = false;
  if (!result.ok) {
    ui.error(result.message);
    return;
  }
  ui.success("预约已提交，等待医院运营接单");
  submitted.value = true;
  router.replace(`/appointments/${result.appointment.id}`);
}

function focusIssue(focus) {
  window.requestAnimationFrame(() => {
    const target = document.querySelector(`[data-booking-error="${focus}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.add("is-attention");
      window.setTimeout(() => target.classList.remove("is-attention"), 1200);
    }
  });
}

function sectionInvalid(name) {
  return validationIssues.value.some((issue) => issue.key === name);
}

function issueText(name) {
  return validationIssues.value.find((issue) => issue.key === name)?.message || "";
}

function topicSuffix(row) {
  if (!row.available) return " · 当前城市不可约";
  if (!row.selectable) return " · 非本月仅供浏览";
  return "";
}

function goDemand() {
  router.push({
    path: "/demands/new",
    query: {
      service: service.value,
      hospitalId: hospitalId.value,
      topic: form.activityTheme || undefined,
      province: form.province,
      city: form.city
    }
  });
}

function closeFlow() {
  if (window.history.state?.back) router.back();
  else router.replace("/");
}
</script>

<style scoped>
.booking-flow .is-attention {
  animation: bookingAttention 1.1s ease;
}

@keyframes bookingAttention {
  0%,
  100% {
    box-shadow: 0 7px 24px rgba(20, 36, 70, 0.045);
  }
  45% {
    box-shadow: 0 0 0 4px rgba(234, 85, 4, 0.14);
  }
}
</style>
