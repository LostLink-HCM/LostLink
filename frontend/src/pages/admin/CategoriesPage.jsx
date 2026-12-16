import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import useMediaQuery from '../../hooks/useMediaQuery'
import useSystemSettings from '../../hooks/useSystemSettings'
import Icon from '../../components/common/Icon'
import Button from '../../components/backoffice/Button'
import Dialog from '../../components/backoffice/Dialog'
import { useHeaderSlot } from '../../components/backoffice/headerSlot'
import AlgorithmTab from '../../components/admin/categories/AlgorithmTab'
import AttributesTab from '../../components/admin/categories/AttributesTab'
import CategoryAvatar from '../../components/admin/categories/CategoryAvatar'
import CategoryList from '../../components/admin/categories/CategoryList'
import CategorySidebar from '../../components/admin/categories/CategorySidebar'
import CategoryTabs from '../../components/admin/categories/CategoryTabs'
import CreateCategoryDialog from '../../components/admin/categories/CreateCategoryDialog'
import DeleteCategoryDialog from '../../components/admin/categories/DeleteCategoryDialog'
import GeneralTab from '../../components/admin/categories/GeneralTab'
import QuestionsTab from '../../components/admin/categories/QuestionsTab'
import RelationsTab from '../../components/admin/categories/RelationsTab'
import {
  archiveAdminCategory,
  createAdminCategory,
  deleteAdminCategoryAttribute,
  deleteAdminCategoryQuestion,
  listAdminCategories,
  saveAdminCategoryAttribute,
  saveAdminCategoryQuestion,
  updateAdminCategoryAlgorithm,
  updateAdminCategoryContents,
  updateAdminCategoryGeneral,
  updateAdminCategoryRelations,
} from '../../api/adminCategories'
import { DEFAULT_SETTINGS } from '../../lib/admin/settings'
import { withoutCategory } from '../../lib/admin/categories'
import { formatDateTime } from '../../lib/dateTime'

const byOrder = (a, b) => a.order - b.order || a.name.localeCompare(b.name, 'vi')
const CATEGORY_TAB_LABELS = {
  general: 'Thông tin chung',
  attributes: 'Thuộc tính',
  relations: 'Quan hệ',
  algorithm: 'Cấu hình thuật toán',
  questions: 'Câu hỏi xác minh',
}

export default function Categories() {
  const [categoryState, setCategoryState] = useState({
    items: [],
    updatedAt: null,
    loading: true,
    error: '',
  })
  const categories = categoryState.items
  useEffect(() => {
    let active = true
    listAdminCategories()
      .then((result) => {
        if (active) setCategoryState({ ...result, loading: false, error: '' })
      })
      .catch((error) => {
        if (active) {
          setCategoryState((current) => ({
            ...current,
            loading: false,
            error: error.message || 'Không tải được danh sách danh mục. Vui lòng thử lại.',
          }))
        }
      })
    return () => {
      active = false
    }
  }, [])
  // Màn hình rộng: danh sách danh mục thành cột trái; hẹp hơn thì dùng dropdown phía trên
  const wide = useMediaQuery('(min-width: 64rem)')
  const headerSlot = useHeaderSlot()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('category')
  const requestedTab = searchParams.get('tab')
  const tab = ['general', 'attributes', 'relations', 'algorithm', 'questions'].includes(
    requestedTab
  )
    ? requestedTab
    : 'general'
  const matchingConfig = useSystemSettings({
    scope: 'matching',
    enabled: tab === 'attributes' || tab === 'algorithm',
  })
  const { systemSettings: matchingSettings } = matchingConfig
  const uFloor = matchingSettings?.values?.uFloor ?? DEFAULT_SETTINGS.uFloor
  const [activeTabDirty, setActiveTabDirty] = useState(false)
  const [pendingNavigation, setPendingNavigation] = useState(null)
  const [panelRevision, setPanelRevision] = useState(0)
  const selectCategory = (id, nextTab = tab) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        if (id) params.set('category', id)
        else params.delete('category')
        params.set('tab', nextTab)
        params.delete('missing')
        params.delete('highlight')
        return params
      },
      { replace: true }
    )
  const [modal, setModal] = useState(null)
  const [recentCategoryId, setRecentCategoryId] = useState(null)
  const missing = searchParams.get('missing') === '1'
  const selected = missing
    ? null
    : selectedId
      ? categories.find((category) => category.id === selectedId || category.slug === selectedId)
      : categories[0]
  const setSelectedId = (id) => {
    if (id === selected?.id) return true
    if (activeTabDirty) {
      setPendingNavigation({
        kind: 'category',
        fromTab: tab,
        targetCategoryId: id,
        targetCategoryName: categories.find((category) => category.id === id)?.name || '',
      })
      return false
    }
    selectCategory(id)
    return true
  }
  const openCreateCategory = () => {
    if (activeTabDirty) {
      setPendingNavigation({ kind: 'create', fromTab: tab })
      return
    }
    setModal('create')
  }
  const openDeleteCategory = () => {
    if (activeTabDirty) {
      setPendingNavigation({ kind: 'delete', fromTab: tab })
      return
    }
    setModal('delete')
  }
  const setTab = (nextTab) => {
    if (nextTab === tab) return true
    if (activeTabDirty) {
      setPendingNavigation({ kind: 'tab', fromTab: tab, targetTab: nextTab })
      return false
    }
    selectCategory(selected?.slug || selected?.id, nextTab)
    return true
  }
  const continueNavigation = () => {
    if (!pendingNavigation) return
    const target = pendingNavigation
    setPendingNavigation(null)
    setActiveTabDirty(false)
    setPanelRevision((current) => current + 1)
    if (target.kind === 'tab') selectCategory(selected?.slug || selected?.id, target.targetTab)
    else if (target.kind === 'category') selectCategory(target.targetCategoryId, tab)
    else setModal(target.kind)
  }
  const applyCategoryUpdate = (updated) =>
    setCategoryState((current) => {
      const previous = current.items.find((category) => category.id === updated.id)
      const previousRecommendations = new Map(
        (previous?.attributes ?? []).map((attribute) => [attribute.id, attribute.mRecommendation])
      )
      const next = {
        ...updated,
        attributes: updated.attributes.map((attribute) => ({
          ...attribute,
          mRecommendation:
            attribute.mRecommendation ?? previousRecommendations.get(attribute.id) ?? null,
        })),
      }
      return {
        ...current,
        items: current.items.map((category) => (category.id === updated.id ? next : category)),
        updatedAt: updated.updatedAt || current.updatedAt,
        error: '',
      }
    })

  const saveGeneral = async (value) => {
    const updated = await updateAdminCategoryGeneral(selected.id, value)
    applyCategoryUpdate(updated)
    return updated
  }

  const saveAlgorithm = async (value) => {
    const updated = await updateAdminCategoryAlgorithm(selected.id, value)
    applyCategoryUpdate(updated)
    return updated
  }

  const saveContents = async (value) => {
    const updated = await updateAdminCategoryContents(selected.id, value)
    applyCategoryUpdate(updated)
    return updated
  }

  const saveRelations = async (value) => {
    const updated = await updateAdminCategoryRelations(selected.id, value)
    applyCategoryUpdate(updated)
    return updated
  }

  const saveAttribute = async (value) => {
    const updated = await saveAdminCategoryAttribute(selected.id, value)
    applyCategoryUpdate(updated)
    return updated
  }

  const removeAttribute = async (id) => {
    const updated = await deleteAdminCategoryAttribute(selected.id, id)
    applyCategoryUpdate(updated)
    return updated
  }

  const saveQuestion = async (id, text) => {
    const updated = await saveAdminCategoryQuestion(selected.id, id, text)
    applyCategoryUpdate(updated)
    return updated
  }

  const removeQuestion = async (id) => {
    const updated = await deleteAdminCategoryQuestion(selected.id, id)
    applyCategoryUpdate(updated)
    return updated
  }

  const createCategory = async (value) => {
    const created = await createAdminCategory(value)
    setRecentCategoryId(created.id)
    setCategoryState((current) => ({
      ...current,
      items: [...current.items, created],
      updatedAt: created.updatedAt || current.updatedAt,
      error: '',
    }))
    selectCategory(created.id, 'general')
  }

  const removeCategory = async () => {
    const archived = await archiveAdminCategory(selected.id)
    const next = withoutCategory(categories, archived.id)
    setCategoryState((current) => ({
      ...current,
      items: withoutCategory(current.items, archived.id),
      updatedAt: archived.updatedAt || current.updatedAt,
      error: '',
    }))
    setSelectedId([...next].sort(byOrder)[0]?.id)
  }

  const sortedCategories = [...categories].sort((a, b) => {
    if (a.id === recentCategoryId) return -1
    if (b.id === recentCategoryId) return 1
    return byOrder(a, b)
  })

  const panelProps = (key) => ({
    role: 'tabpanel',
    id: `category-panel-${key}`,
    'aria-labelledby': `category-tab-${key}`,
    hidden: tab !== key,
    className: 'mt-5',
  })

  return (
    <div className="mx-auto max-w-[1640px] px-8 pt-7 pb-10 text-ink max-[1200px]:px-[22px] max-sm:px-4 max-sm:pt-[22px]">
      {categoryState.error && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-danger-soft bg-danger-soft p-3 text-small text-danger-ink"
        >
          <span className="min-w-0 flex-1">{categoryState.error}</span>
          <Button
            size="sm"
            onClick={() => {
              setCategoryState((current) => ({ ...current, loading: true, error: '' }))
              listAdminCategories()
                .then((result) => setCategoryState({ ...result, loading: false, error: '' }))
                .catch((error) =>
                  setCategoryState((current) => ({
                    ...current,
                    loading: false,
                    error: error.message || 'Không tải được danh sách danh mục. Vui lòng thử lại.',
                  }))
                )
            }}
          >
            Thử lại
          </Button>
        </div>
      )}
      {/* Mốc cập nhật của cả bộ danh mục: đặt trên thanh tiêu đề, cạnh ngày hôm nay */}
      {headerSlot &&
        createPortal(
          <p
            role="status"
            className="m-0 ml-auto hidden items-center gap-1.5 border-r border-line pr-3 text-caption text-ink-muted md:flex"
          >
            <Icon name="history" size={15} className="shrink-0" />
            {categoryState.updatedAt ? (
              <span className="whitespace-nowrap">
                Cập nhật lần cuối{' '}
                <time dateTime={categoryState.updatedAt}>
                  {formatDateTime(categoryState.updatedAt)}
                </time>
              </span>
            ) : (
              <span className="whitespace-nowrap">Chưa có cập nhật</span>
            )}
          </p>,
          headerSlot
        )}
      {(missing || (!categoryState.loading && selectedId && !selected)) && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-danger-soft bg-danger-soft p-3 text-small text-danger-ink"
        >
          {missing ? 'Đối tượng không còn tồn tại.' : 'Không tìm thấy danh mục trên trang quản lý.'}
        </p>
      )}
      <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start lg:gap-5">
        {wide ? (
          <CategorySidebar
            categories={sortedCategories}
            total={categories.length}
            loading={categoryState.loading}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            onAdd={openCreateCategory}
          />
        ) : (
          <div className="mb-4.5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <CategoryList
              categories={sortedCategories}
              total={categories.length}
              loading={categoryState.loading}
              selectedId={selected?.id}
              onSelect={setSelectedId}
            />
            <Button
              className="max-[640px]:w-full"
              variant="primary"
              icon="plus"
              onClick={openCreateCategory}
            >
              Thêm danh mục
            </Button>
          </div>
        )}

        <div className="min-w-0">
          {selected && (
            <section
              className="min-w-0 overflow-clip rounded-2xl border border-line bg-white shadow-[0_4px_14px_#16233a0d]"
              aria-label={`Chi tiết danh mục ${selected.name}`}
            >
              <header className="border-b border-line bg-surface-muted px-6 pt-5 max-[1100px]:px-4.5 max-[1100px]:pt-4 max-sm:px-4 max-sm:pt-4">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <CategoryAvatar
                      src={selected.icon}
                      className="size-11 rounded-xl shadow-raised"
                    />
                    <h2 className="m-0 min-w-0 text-xl font-bold tracking-[-.3px] break-words text-tone">
                      {selected.name}
                    </h2>
                  </div>
                  <Button
                    className="text-caption max-sm:w-full"
                    variant="danger-quiet"
                    icon="trash"
                    disabled={categories.length <= 1}
                    onClick={openDeleteCategory}
                  >
                    Xóa danh mục
                  </Button>
                </div>

                <CategoryTabs value={tab} dirty={activeTabDirty} onChange={setTab} />
              </header>

              <div
                key={`${selected.id}-${tab}-${panelRevision}`}
                className="px-6 pb-6 max-[1100px]:px-4.5 max-[1100px]:pb-4.5 max-sm:px-4 max-sm:pb-4"
              >
                <div {...panelProps('general')}>
                  <GeneralTab
                    category={selected}
                    categories={categories}
                    onSave={saveGeneral}
                    onDirtyChange={setActiveTabDirty}
                  />
                </div>
                <div {...panelProps('attributes')}>
                  <AttributesTab
                    category={selected}
                    uFloor={uFloor}
                    uFloorReady={Boolean(matchingSettings)}
                    onSaveAttribute={saveAttribute}
                    onRemoveAttribute={removeAttribute}
                    onSaveContents={saveContents}
                    onDirtyChange={setActiveTabDirty}
                  />
                </div>
                <div {...panelProps('relations')}>
                  <RelationsTab
                    category={selected}
                    categories={categories}
                    onSave={saveRelations}
                    onDirtyChange={setActiveTabDirty}
                  />
                </div>
                <div {...panelProps('algorithm')}>
                  <AlgorithmTab
                    category={selected}
                    onSave={saveAlgorithm}
                    matchingConfig={matchingConfig}
                    onDirtyChange={setActiveTabDirty}
                  />
                </div>
                <div {...panelProps('questions')}>
                  <QuestionsTab
                    category={selected}
                    onSaveQuestion={saveQuestion}
                    onRemoveQuestion={removeQuestion}
                    onDirtyChange={setActiveTabDirty}
                  />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {modal === 'create' && (
        <CreateCategoryDialog
          categories={[...categories].sort(byOrder)}
          onSubmit={createCategory}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'delete' && selected && (
        <DeleteCategoryDialog
          category={selected}
          categories={categories}
          onConfirm={removeCategory}
          onClose={() => setModal(null)}
        />
      )}
      {pendingNavigation && (
        <Dialog
          size="sm"
          title="Có thay đổi chưa lưu"
          onClose={() => setPendingNavigation(null)}
          footer={
            <>
              <Button data-autofocus onClick={() => setPendingNavigation(null)}>
                Hủy
              </Button>
              <Button variant="primary" onClick={continueNavigation}>
                Tiếp tục
              </Button>
            </>
          }
        >
          <p className="text-body leading-relaxed text-ink-secondary">
            {pendingNavigation.kind === 'tab'
              ? `Bạn có thay đổi chưa lưu trong tab “${CATEGORY_TAB_LABELS[pendingNavigation.fromTab]}”. Nếu tiếp tục, các thay đổi sẽ bị mất. Bạn có muốn tiếp tục không?`
              : pendingNavigation.kind === 'category'
                ? `Bạn có thay đổi chưa lưu trong tab “${CATEGORY_TAB_LABELS[pendingNavigation.fromTab]}”. Nếu chuyển sang danh mục “${pendingNavigation.targetCategoryName}”, các thay đổi sẽ bị mất. Bạn có muốn tiếp tục không?`
                : `Bạn có thay đổi chưa lưu trong tab “${CATEGORY_TAB_LABELS[pendingNavigation.fromTab]}”. Nếu tiếp tục, các thay đổi sẽ bị mất. Bạn có muốn tiếp tục không?`}
          </p>
        </Dialog>
      )}
    </div>
  )
}
