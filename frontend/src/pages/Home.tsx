import { Hero } from '../components/home/Hero'
import { Products } from '../components/home/Products'
import { Ritual } from '../components/home/Ritual'
import { ServiceMenu } from '../components/home/ServiceMenu'
import { Steps } from '../components/home/Steps'
import { Story } from '../components/home/Story'
import { Chairs } from '../components/home/Chairs'
import { PhoneBar } from '../components/PhoneBar'

export default function Home() {
  return (
    <>
      <Hero />
      <ServiceMenu />
      <Chairs />
      <Ritual />
      <Steps />
      <Products />
      <Story />
      <PhoneBar />
    </>
  )
}
