import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PlannedFeatureView from '../../src/components/common/PlannedFeatureView.vue'
import { plannedFeatures } from '../../src/app/navigation'

describe('feature availability', () => {
  it('clearly explains that planned features have no live data', () => {
    const wrapper = mount(PlannedFeatureView, {
      props: { feature: plannedFeatures['/batteri'] },
      global: { stubs: { RouterLink: true } },
    })
    expect(wrapper.text()).toContain('Kommande funktion')
    expect(wrapper.text()).toContain('ännu inga verkliga data eller beräkningar')
  })
})
